import { describe, expect, it } from "vitest";
import { surfaceHeightAt, textSurfaceOf } from "./TextSurface";
import { gridfinityItemOf } from "./gridfinity/Gridfinity";
import { defaultGridfinityParams } from "./gridfinity/GridfinityParams";
import ItemType from "../ItemType";

const square = (half: number) => [
  { points: [ { x: -half, y: -half }, { x: half, y: -half }, { x: half, y: half }, { x: -half, y: half } ] },
];

const organizerWith = (items: any[]) => {
  const org: any = gridfinityItemOf({ ...defaultGridfinityParams(), xSize: 2, ySize: 2, height: 4, keepFull: true }, [], { x: 0, y: 0 });
  org.items = items;
  return org;
};

describe("text surface", () => {
  const top = 23;
  const cutout = {
    id: "c", type: ItemType.Contour, name: "Tool", points: square(15), height: 10,
    cutout: { clearance: 0.5, chamfer: 1 }, translation: { x: 0, y: 0, z: top }, rotation: { x: 0, y: 0, z: 0 },
  };
  it("is the top face away from cutouts and the pocket floor inside one", () => {
    const org = organizerWith([cutout]);
    expect(surfaceHeightAt(org, { x: 30, y: 30 })).toBeCloseTo(top);
    expect(surfaceHeightAt(org, { x: 0, y: 0 })).toBeCloseTo(top - 10);
  });
  it("snaps text to the floor under its centre and warns when it spans an edge", () => {
    const org = organizerWith([cutout]);
    const small = textSurfaceOf(org, { text: "AB", fontSize: 5, translation: { x: -5, y: -2, z: 0 } });
    expect(small.z).toBeCloseTo(top - 10);
    expect(small.onFloor).toBe(true);
    expect(small.spans).toBe(false);
    const wide = textSurfaceOf(org, { text: "ABCDEFGHIJ", fontSize: 6, translation: { x: -10, y: -2, z: 0 } });
    expect(wide.spans).toBe(true);
  });
  it("keeps the floor limit", () => {
    const org = organizerWith([{ ...cutout, height: 40 }]);
    expect(surfaceHeightAt(org, { x: 0, y: 0 })).toBeCloseTo(org.params.wallThickness);
  });
});

describe("text on a created pocket", () => {
  it("sits on a box pocket's floor", () => {
    const pocket = { id: "p", type: ItemType.Primitive, name: "Pocket", params: { type: "box", width: 30, length: 20, height: 21.8, cornerRadius: 2 },
      translation: { x: 0, y: 0, z: 1.2 }, rotation: { x: 0, y: 0, z: 0 } };
    const org = organizerWith([pocket]);
    expect(surfaceHeightAt(org, { x: 0, y: 0 })).toBeCloseTo(1.2);
    expect(surfaceHeightAt(org, { x: 14.9, y: 9.9 })).toBeCloseTo(23);
  });
});

describe("centre in pocket", () => {
  it("moves text to the middle of the pocket under it", async () => {
    const { centreInPocketShift, textCentreOf } = await import("./TextSurface");
    const pocket = { id: "p", type: ItemType.Primitive, name: "Pocket", params: { type: "box", width: 40, length: 20, height: 10 },
      translation: { x: 10, y: 5, z: 13 }, rotation: { x: 0, y: 0, z: 0 } };
    const org = organizerWith([pocket]);
    const text = { text: "AB", fontSize: 5, translation: { x: 0, y: 0, z: 0 } };
    const shift = centreInPocketShift(org, text, "both")!;
    const moved = textCentreOf({ ...text, translation: { x: shift.x, y: shift.y, z: 0 } });
    expect(moved.x).toBeCloseTo(10);
    expect(moved.y).toBeCloseTo(5);
    expect(centreInPocketShift(org, text, "x")!.y).toBe(0);
    expect(centreInPocketShift(org, { ...text, translation: { x: 40, y: 40, z: 0 } }, "both")).toBeUndefined();
  });
});

describe("text on a pocket floor", () => {
  it("lies along a bonus pocket's long side, centred, sized to fit", async () => {
    const { textOnPocketFloor } = await import("./PlacedText");
    const { textCentreOf } = await import("./TextSurface");
    const pocket: any = { id: "p", type: ItemType.Primitive, params: { type: "box", width: 20, length: 60, height: 10 } };
    const text: any = textOnPocketFloor(pocket, { id: "t", type: ItemType.Text, text: "Text", fontSize: 10 } as any);
    expect(text.rotation.z).toBe(90);
    expect(text.fontSize).toBeLessThanOrEqual(10);
    const c = textCentreOf(text);
    expect(c.x).toBeCloseTo(0);
    expect(c.y).toBeCloseTo(0);
  });
});
