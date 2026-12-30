import { describe, expect, test } from "vitest";
import { migrateModelData, newModelData } from "./Migration";
import ItemType from "./ItemType";
import { gridfinityItemOf } from "./item/gridfinity/Gridfinity";
import { defaultGridfinityParams } from "./item/gridfinity/GridfinityParams";
import { primitiveOf } from "./item/Primitive";
import PrimitiveType from "./item/PrimitiveType";
import { forModelData } from "./ForModelData";
import { organizerIssuesOf, findFreeCell, organizerOffsetOf, maxHeightUnitsFor } from "./item/drawer/DrawerLayout";
import { drawerItemOf, defaultDrawerParams } from "./item/drawer/Drawer";

const legacy = () => {
  const box = gridfinityItemOf({ ...defaultGridfinityParams(), xSize: 5, ySize: 2, height: 6 });
  return { items: [{ ...box, name: "Gridfinity" }, primitiveOf(PrimitiveType.BOX)] };
};

describe("migrateModelData", () => {
  test("wraps a legacy flat model into drawer > organizer > items", () => {
    const old = legacy();
    const migrated = migrateModelData(old);
    expect(migrated.items).toHaveLength(1);
    const drawer = migrated.items[0] as any;
    expect(drawer.type).toBe(ItemType.Drawer);
    expect(drawer.params).toMatchObject({ xCount: 5, yCount: 2, gridSize: 42 });
    expect(drawer.params.depth).toBeGreaterThanOrEqual(6 * 7 + 4.4);
    const organizer = drawer.items[0];
    expect(organizer.type).toBe(ItemType.Gridfinity);
    expect(organizer.name).toBe("Organizer");
    expect(organizer.items.map((it: any) => it.id)).toEqual([old.items[1].id]);
  });

  test("is idempotent", () => {
    const once = migrateModelData(legacy());
    expect(migrateModelData(once)).toEqual(once);
  });

  test("forces organizers onto the drawer grid size", () => {
    const data = newModelData();
    const drawer = data.items[0] as any;
    drawer.params.gridSize = 50;
    const migrated = migrateModelData(data).items[0] as any;
    expect(migrated.items[0].params.gridSize).toBe(50);
  });
});

describe("tree queries across drawer and organizers", () => {
  test("find, parent, update and delete reach cutouts inside organizers", () => {
    const data = migrateModelData(legacy());
    const drawer = data.items[0] as any;
    const organizer = drawer.items[0];
    const cutout = organizer.items[0];
    const api = forModelData(data);
    expect(api.findById(cutout.id)?.id).toBe(cutout.id);
    expect(api.findParentId(cutout.id)).toBe(organizer.id);
    expect(api.findParentId(organizer.id)).toBe(drawer.id);
    expect(api.doesItem(drawer.id).hasChild(cutout.id)).toBe(true);
    const renamed = forModelData(api.updateItem({ ...cutout, name: "X" })).findById(cutout.id);
    expect(renamed?.name).toBe("X");
    expect(forModelData(api.deleteById(cutout.id)).findById(cutout.id)).toBeUndefined();
  });

  test("new items go into the organizer, never directly into the drawer", () => {
    const data = migrateModelData(legacy());
    const drawer = data.items[0] as any;
    const organizer = drawer.items[0];
    const api = forModelData(data);
    expect(api.getParentIdForObjectCreation(drawer)).toBe(organizer.id);
    expect(api.getParentIdForObjectCreation(undefined)).toBe(organizer.id);
    expect(api.getParentIdForObjectCreation(organizer.items[0])).toBe(organizer.id);
  });

  test("duplicating an organizer places the copy in a free spot", () => {
    const data = newModelData();
    const drawer = data.items[0] as any;
    const organizer = drawer.items[0];
    const duplicated = forModelData(data).duplicateItem(organizer);
    const copies = (duplicated.items[0] as any).items;
    expect(copies).toHaveLength(2);
    expect(copies[1].cell).not.toEqual(copies[0].cell);
    expect(organizerIssuesOf(duplicated.items[0] as any)).toEqual([]);
  });
});

describe("drawer layout", () => {
  const drawer = drawerItemOf({ ...defaultDrawerParams(), xCount: 6, yCount: 4, depth: 50 });
  const organizer = gridfinityItemOf({ ...defaultGridfinityParams(), xSize: 2, ySize: 1, height: 6 }, [], { x: 1, y: 2 });

  test("organizer offset is measured from the drawer centre", () => {
    expect(organizerOffsetOf(drawer.params, organizer)).toEqual({ x: -126 + 2 * 42, y: -84 + 2.5 * 42, z: 0 });
  });

  test("finds free cells around existing organizers", () => {
    const withOne = { ...drawer, items: [{ ...organizer, cell: { x: 0, y: 0 } }] };
    expect(findFreeCell(withOne, organizer.params)).toEqual({ x: 2, y: 0 });
    expect(findFreeCell(withOne, { ...organizer.params, xSize: 7 })).toBeUndefined();
  });

  test("reports stacking, out of bounds and too tall", () => {
    const a = { ...organizer, name: "A", cell: { x: 0, y: 0 } };
    const b = { ...organizer, id: "b", name: "B", cell: { x: 1, y: 0 } };
    const c = { ...organizer, id: "c", name: "C", cell: { x: 5, y: 3 }, params: { ...organizer.params, height: 7 } };
    const messages = organizerIssuesOf({ ...drawer, items: [a, b, c] }).map((it) => it.message);
    expect(messages.some((it) => it.includes("B is only partly supported"))).toBe(true);
    expect(messages.some((it) => it.includes("C extends outside"))).toBe(true);
    expect(messages.some((it) => it.includes("more than the 50 mm"))).toBe(true);
    expect(maxHeightUnitsFor(drawer.params, true)).toBe(6);
  });
});

describe("canvas to drawer", () => {
  test("projects saved with canvases open with drawers", () => {
    const legacy = {
      items: [
        { id: "a", type: "canvas", name: "Canvas", params: { depth: 60, gridSize: 42, xCount: 6, yCount: 4 }, items: [] },
        { id: "b", type: "canvas", name: "Top drawer", params: { depth: 60, gridSize: 42, xCount: 3, yCount: 2 }, items: [] },
      ],
    } as any;
    const migrated = migrateModelData(legacy);
    expect(migrated.items.map((it) => it.type)).toEqual([ItemType.Drawer, ItemType.Drawer]);
    expect(migrated.items.map((it) => it.name)).toEqual(["Drawer", "Top drawer"]);
  });

  test("finger pulls become finger holes on the outline", () => {
    const contour = {
      id: "c",
      type: ItemType.Contour,
      name: "Cutout",
      points: [{ points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }] }],
      height: 5,
      offset: { x: 0, y: 0 },
      cutout: { clearance: 0.5, chamfer: 1, fingerNotch: false, notchDiameter: 20, notchOffsetX: 0, notchOffsetY: 0, notchDepth: 0, fingerPulls: [0], pullWidth: 18, pullExtraDepth: 3 },
    } as any;
    const organizer = { ...gridfinityItemOf(defaultGridfinityParams()), items: [contour] };
    const drawer = drawerItemOf(defaultDrawerParams(), [organizer]);
    const migrated = migrateModelData({ items: [drawer] } as any) as any;
    const cutout = migrated.items[0].items[0].items[0].cutout;
    expect(cutout.fingerPulls).toBeUndefined();
    expect(cutout.fingerHoles).toEqual([{ x: 0, y: 0 }]);
    expect(cutout.holeDiameter).toBe(18);
    expect(cutout.holeDepth).toBe(3);
  });
});
