import { describe, expect, it } from "vitest";
import { normalizeModelData } from "./Normalize";
import { gridfinityItemOf } from "./item/gridfinity/Gridfinity";
import { defaultGridfinityParams } from "./item/gridfinity/GridfinityParams";
import ItemType from "./ItemType";

const dataWith = (child: any, keepFull = true) => {
  const org: any = gridfinityItemOf({ ...defaultGridfinityParams(), xSize: 2, ySize: 2, height: 4, keepFull }, [], { x: 0, y: 0 });
  org.items = [child];
  return { items: [{ id: "d", type: ItemType.Drawer, name: "Drawer", params: {}, items: [org] }] } as any;
};
const childOf = (data: any) => data.items[0].items[0].items[0];

describe("normalize", () => {
  const box = { id: "b", type: ItemType.Primitive, name: "Pocket", params: { type: "box", width: 20, length: 20, height: 10 },
    translation: { x: 0, y: 0, z: 1.2 }, rotation: { x: 0, y: 0, z: 0 } };
  it("keeps a box pocket's top on the organizer's top when its depth changes", () => {
    const result = childOf(normalizeModelData(dataWith(box)));
    expect(result.translation.z).toBeCloseTo(23 - 10);
  });
  it("limits a pocket's depth to the floor", () => {
    const result = childOf(normalizeModelData(dataWith({ ...box, params: { ...box.params, height: 40 } })));
    expect(result.params.height).toBeCloseTo(23 - 1.2);
    expect(result.translation.z).toBeCloseTo(1.2);
  });
  it("lays tilted cutouts flat", () => {
    const cutout = { id: "c", type: ItemType.Contour, name: "Tool", points: [], height: 5, translation: { x: 0, y: 0, z: 23 }, rotation: { x: 10, y: 5, z: 30 } };
    const result = childOf(normalizeModelData(dataWith(cutout)));
    expect(result.rotation).toEqual({ x: 0, y: 0, z: 30 });
  });
});

describe("text inside a tool cutout", () => {
  it("sits on the cutout's floor, placed in the cutout's frame", () => {
    const text = { id: "t", type: ItemType.Text, name: "Text", text: "A", fontSize: 4, height: 1, style: "raised",
      translation: { x: -1, y: -1, z: 0 }, rotation: { x: 0, y: 0, z: 0 } };
    const cutout = { id: "c", type: ItemType.Contour, name: "Tool", height: 8, cutout: { clearance: 0.5, chamfer: 1 },
      points: [{ points: [{ x: -10, y: -10 }, { x: 10, y: -10 }, { x: 10, y: 10 }, { x: -10, y: 10 }] }],
      translation: { x: 20, y: 0, z: 23 }, rotation: { x: 0, y: 0, z: 90 }, items: [text] };
    const result = childOf(normalizeModelData(dataWith(cutout)));
    expect(result.items[0].translation.z).toBeCloseTo(-8);
  });
});

describe("text follows the pocket under its centre", () => {
  const pocket = { id: "p", type: ItemType.Primitive, name: "Bonus Pocket", params: { type: "box", width: 30, length: 20, height: 10 },
    translation: { x: 20, y: 0, z: 13 }, rotation: { x: 0, y: 0, z: 0 } };
  const text = (x: number) => ({ id: "t", type: ItemType.Text, name: "Text", text: "AB", fontSize: 5, height: 1, style: "raised",
    translation: { x, y: -1.8, z: 23 }, rotation: { x: 0, y: 0, z: 0 } });
  const organizerOf = (data: any) => data.items[0].items[0];
  it("moves into the pocket, keeping its place, and back out", () => {
    const data = dataWith(pocket);
    organizerOf(data).items.push(text(17));
    const inside = organizerOf(normalizeModelData(data));
    expect(inside.items.map((it: any) => it.id)).toEqual(["p"]);
    expect(inside.items[0].items[0].translation.x).toBeCloseTo(-3);
    expect(inside.items[0].items[0].translation.z).toBeCloseTo(0); // a box pocket's frame starts at its floor
    // Moved off the pocket: back to the organizer.
    const moved = { ...inside, items: [{ ...inside.items[0], items: [{ ...inside.items[0].items[0], translation: { x: 30, y: 30, z: -10 } }] }] };
    const out = organizerOf(normalizeModelData({ items: [{ ...data.items[0], items: [moved] }] } as any));
    expect(out.items.map((it: any) => it.id)).toEqual(["p", "t"]);
    expect(out.items[1].translation.x).toBeCloseTo(50);
  });
});
