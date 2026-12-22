import { describe, expect, test } from "vitest";
import Point from "../Point";
import { axisPoints, cutoutZoneFrame, suggestedSplitOf, toolAxisOf, splitLinePoints, zoneIndexAt, ToolZones } from "./ToolZones";

const rect = (x0: number, y0: number, x1: number, y1: number): Point[] => [
  { x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 },
];
const turn = (ring: Point[], deg: number): Point[] => {
  const a = (deg * Math.PI) / 180;
  return ring.map((p) => ({ x: p.x * Math.cos(a) - p.y * Math.sin(a), y: p.x * Math.sin(a) + p.y * Math.cos(a) }));
};
// Screwdriver: 30 mm wide handle 0..100, 7 mm shaft 100..200, as one ring.
const screwdriver: Point[] = [
  { x: 0, y: -15 }, { x: 100, y: -15 }, { x: 100, y: -3.5 }, { x: 200, y: -3.5 },
  { x: 200, y: 3.5 }, { x: 100, y: 3.5 }, { x: 100, y: 15 }, { x: 0, y: 15 },
];
// Claw hammer: 34 mm handle 0..300 with a lopsided head and claw at x 285..340.
const hammer: Point[] = [
  { x: 0, y: -17 }, { x: 285, y: -17 }, { x: 285, y: -30 }, { x: 340, y: -30 },
  { x: 340, y: 40 }, { x: 330, y: 70 }, { x: 322, y: 105 }, { x: 312, y: 108 },
  { x: 305, y: 80 }, { x: 292, y: 55 }, { x: 285, y: 40 }, { x: 285, y: 17 }, { x: 0, y: 17 },
];
const angleError = (found: number, truth: number) => ((((found - truth) % 180) + 270) % 180) - 90;

describe("ToolZones", () => {
  test.each([0, 23, 71, 135])("finds a screwdriver's axis turned %i°", (deg) => {
    expect(Math.abs(angleError(toolAxisOf([turn(screwdriver, deg)]), deg))).toBeLessThan(0.6);
  });
  test.each([0, 23, 71])("finds a claw hammer's handle axis turned %i°", (deg) => {
    expect(Math.abs(angleError(toolAxisOf([turn(hammer, deg)]), deg))).toBeLessThan(1);
  });
  test("suggests the split where the screwdriver narrows", () => {
    const split = suggestedSplitOf([screwdriver], 0)!;
    expect(Math.abs(split - 100)).toBeLessThan(4);
    expect(suggestedSplitOf([rect(0, -5, 200, 5)], 0)).toBeUndefined();
  });
  test.each([1, 2])("zones keep their order through a mirror and a turn (%i splits)", (count) => {
    const zones: ToolZones = { angle: 30, splits: count == 1 ? [40] : [40, 90], depths: count == 1 ? [20, 5] : [20, 5, 12] };
    // Photo to cutout: mirror in Y, then turn so the axis lies along X.
    const move = (p: Point) => turn([{ x: p.x + 7, y: -p.y - 3 }], 30)[0];
    const axis = axisPoints(zones);
    const cutout = {
      lines: splitLinePoints(zones).map((it) => ({ a: move(it.a), b: move(it.b) })),
      depths: zones.depths,
      axis: { from: move(axis.from), to: move(axis.to) },
    };
    const at = (s: number) => {
      const a = (30 * Math.PI) / 180;
      return move({ x: Math.cos(a) * s, y: Math.sin(a) * s });
    };
    expect(zoneIndexAt(cutout, at(10))).toBe(0);
    expect(zoneIndexAt(cutout, at(60))).toBe(1);
    if (count == 2) expect(zoneIndexAt(cutout, at(120))).toBe(2);
  });
  test("split lines come back in order along the axis", () => {
    const lines = splitLinePoints({ angle: 30, splits: [40, 120], depths: [20, 10, 5] });
    const frame = cutoutZoneFrame({ lines, depths: [20, 10, 5] })!;
    expect(frame.positions[1] - frame.positions[0]).toBeCloseTo(80, 5);
  });
});
