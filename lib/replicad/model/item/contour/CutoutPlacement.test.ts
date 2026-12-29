import { describe, expect, it } from "vitest";
import {
  centreAlignShiftOf,
  edgeAlignShiftOf,
  insideBoundsOf,
  offsetShiftOf,
  pocketBoundsOf,
  shiftedCutout,
  PlacedCutout,
} from "./CutoutPlacement";
import { defaultGridfinityParams } from "../gridfinity/GridfinityParams";

const rect = (w: number, h: number) => [
  {
    points: [
      { x: -w / 2, y: -h / 2 },
      { x: w / 2, y: -h / 2 },
      { x: w / 2, y: h / 2 },
      { x: -w / 2, y: h / 2 },
    ],
  },
];
const noGrow = { clearance: 0, chamfer: 0, fingerNotch: false, notchDiameter: 0, notchOffsetX: 0, notchOffsetY: 0, notchDepth: 0 };

describe("cutout placement", () => {
  it("includes clearance and chamfer and follows rotation", () => {
    const b = pocketBoundsOf({ points: rect(100, 20), translation: { x: 10, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 90 } })!;
    // default clearance 0.5 + chamfer 1
    expect(b.maxX - b.minX).toBeCloseTo(23, 1);
    expect(b.maxY - b.minY).toBeCloseTo(103, 1);
    expect((b.minX + b.maxX) / 2).toBeCloseTo(10, 3);
  });

  it("puts the pocket edge against the inside of the wall", () => {
    const params = { ...defaultGridfinityParams(), xSize: 2, ySize: 1 };
    const inside = insideBoundsOf(params);
    expect(inside.minX).toBeCloseTo(-(84 - 0.5) / 2 + 1.2);
    const item: PlacedCutout = { points: rect(40, 20), cutout: noGrow };
    const left = shiftedCutout(item, edgeAlignShiftOf(pocketBoundsOf(item)!, inside, "left"));
    expect(pocketBoundsOf(left)!.minX).toBeCloseTo(inside.minX, 3);
    const back = shiftedCutout(item, edgeAlignShiftOf(pocketBoundsOf(item)!, inside, "back"));
    expect(pocketBoundsOf(back)!.maxY).toBeCloseTo(inside.maxY, 3);
    expect(back.translation!.x).toBe(0);
  });

  it("aligns centres on one axis", () => {
    const a = { points: rect(10, 10), cutout: noGrow, translation: { x: 5, y: 7, z: 0 } };
    const b = { points: rect(30, 10), cutout: noGrow, translation: { x: -20, y: 30, z: 0 } };
    expect(centreAlignShiftOf(pocketBoundsOf(a)!, pocketBoundsOf(b)!, "x")).toEqual({ x: -25, y: 0 });
    expect(centreAlignShiftOf(pocketBoundsOf(a)!, pocketBoundsOf(b)!, "y")).toEqual({ x: 0, y: 23 });
  });

  it("offsets to an exact gap on the side it is on", () => {
    const a = { points: rect(10, 10), cutout: noGrow, translation: { x: 40, y: 2, z: 0 } };
    const b = { points: rect(20, 10), cutout: noGrow, translation: { x: 0, y: 0, z: 0 } };
    const moved = shiftedCutout(a, offsetShiftOf(pocketBoundsOf(a)!, pocketBoundsOf(b)!, 3));
    expect(pocketBoundsOf(moved)!.minX - pocketBoundsOf(b)!.maxX).toBeCloseTo(3, 3);
    expect(moved.translation!.y).toBe(2);
    const below = { ...a, translation: { x: 1, y: -50, z: 0 } };
    const movedBelow = shiftedCutout(below, offsetShiftOf(pocketBoundsOf(below)!, pocketBoundsOf(b)!, 2));
    expect(pocketBoundsOf(b)!.minY - pocketBoundsOf(movedBelow)!.maxY).toBeCloseTo(2, 3);
  });
});
