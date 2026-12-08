import { describe, expect, test } from "vitest";
import { migrateModelData, newModelData } from "./Migration";
import ItemType from "./ItemType";
import { gridfinityItemOf } from "./item/gridfinity/Gridfinity";
import { defaultGridfinityParams } from "./item/gridfinity/GridfinityParams";
import { primitiveOf } from "./item/Primitive";
import PrimitiveType from "./item/PrimitiveType";
import { forModelData } from "./ForModelData";
import { organizerIssuesOf, findFreeCell, organizerOffsetOf, maxHeightUnitsFor } from "./item/canvas/CanvasLayout";
import { canvasItemOf, defaultCanvasParams } from "./item/canvas/Canvas";

const legacy = () => {
  const box = gridfinityItemOf({ ...defaultGridfinityParams(), xSize: 5, ySize: 2, height: 6 });
  return { items: [{ ...box, name: "Gridfinity" }, primitiveOf(PrimitiveType.BOX)] };
};

describe("migrateModelData", () => {
  test("wraps a legacy flat model into canvas > organizer > items", () => {
    const old = legacy();
    const migrated = migrateModelData(old);
    expect(migrated.items).toHaveLength(1);
    const canvas = migrated.items[0] as any;
    expect(canvas.type).toBe(ItemType.Canvas);
    expect(canvas.params).toMatchObject({ xCount: 5, yCount: 2, gridSize: 42 });
    expect(canvas.params.depth).toBeGreaterThanOrEqual(6 * 7 + 4.4);
    const organizer = canvas.items[0];
    expect(organizer.type).toBe(ItemType.Gridfinity);
    expect(organizer.name).toBe("Organizer");
    expect(organizer.items.map((it: any) => it.id)).toEqual([old.items[1].id]);
  });

  test("is idempotent", () => {
    const once = migrateModelData(legacy());
    expect(migrateModelData(once)).toEqual(once);
  });

  test("forces organizers onto the canvas grid size", () => {
    const data = newModelData();
    const canvas = data.items[0] as any;
    canvas.params.gridSize = 50;
    const migrated = migrateModelData(data).items[0] as any;
    expect(migrated.items[0].params.gridSize).toBe(50);
  });
});

describe("tree queries across canvas and organizers", () => {
  test("find, parent, update and delete reach cutouts inside organizers", () => {
    const data = migrateModelData(legacy());
    const canvas = data.items[0] as any;
    const organizer = canvas.items[0];
    const cutout = organizer.items[0];
    const api = forModelData(data);
    expect(api.findById(cutout.id)?.id).toBe(cutout.id);
    expect(api.findParentId(cutout.id)).toBe(organizer.id);
    expect(api.findParentId(organizer.id)).toBe(canvas.id);
    expect(api.doesItem(canvas.id).hasChild(cutout.id)).toBe(true);
    const renamed = forModelData(api.updateItem({ ...cutout, name: "X" })).findById(cutout.id);
    expect(renamed?.name).toBe("X");
    expect(forModelData(api.deleteById(cutout.id)).findById(cutout.id)).toBeUndefined();
  });

  test("new items go into the organizer, never directly into the canvas", () => {
    const data = migrateModelData(legacy());
    const canvas = data.items[0] as any;
    const organizer = canvas.items[0];
    const api = forModelData(data);
    expect(api.getParentIdForObjectCreation(canvas)).toBe(organizer.id);
    expect(api.getParentIdForObjectCreation(undefined)).toBe(organizer.id);
    expect(api.getParentIdForObjectCreation(organizer.items[0])).toBe(organizer.id);
  });

  test("duplicating an organizer places the copy in a free spot", () => {
    const data = newModelData();
    const canvas = data.items[0] as any;
    const organizer = canvas.items[0];
    const duplicated = forModelData(data).duplicateItem(organizer);
    const copies = (duplicated.items[0] as any).items;
    expect(copies).toHaveLength(2);
    expect(copies[1].cell).not.toEqual(copies[0].cell);
    expect(organizerIssuesOf(duplicated.items[0] as any)).toEqual([]);
  });
});

describe("canvas layout", () => {
  const canvas = canvasItemOf({ ...defaultCanvasParams(), xCount: 6, yCount: 4, depth: 50 });
  const organizer = gridfinityItemOf({ ...defaultGridfinityParams(), xSize: 2, ySize: 1, height: 6 }, [], { x: 1, y: 2 });

  test("organizer offset is measured from the canvas centre", () => {
    expect(organizerOffsetOf(canvas.params, organizer)).toEqual({ x: -126 + 2 * 42, y: -84 + 2.5 * 42, z: 0 });
  });

  test("finds free cells around existing organizers", () => {
    const withOne = { ...canvas, items: [{ ...organizer, cell: { x: 0, y: 0 } }] };
    expect(findFreeCell(withOne, organizer.params)).toEqual({ x: 2, y: 0 });
    expect(findFreeCell(withOne, { ...organizer.params, xSize: 7 })).toBeUndefined();
  });

  test("reports overlap, out of bounds and too tall", () => {
    const a = { ...organizer, name: "A", cell: { x: 0, y: 0 } };
    const b = { ...organizer, id: "b", name: "B", cell: { x: 1, y: 0 } };
    const c = { ...organizer, id: "c", name: "C", cell: { x: 5, y: 3 }, params: { ...organizer.params, height: 7 } };
    const messages = organizerIssuesOf({ ...canvas, items: [a, b, c] }).map((it) => it.message);
    expect(messages.some((it) => it.includes("A overlaps B"))).toBe(true);
    expect(messages.some((it) => it.includes("C extends outside"))).toBe(true);
    expect(messages.some((it) => it.includes("more than the 50 mm"))).toBe(true);
    expect(maxHeightUnitsFor(canvas.params, true)).toBe(6);
  });
});
