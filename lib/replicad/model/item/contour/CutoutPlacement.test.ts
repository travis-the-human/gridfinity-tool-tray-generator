import { describe, expect, it } from "vitest";
import {
  alignAllShiftsOf,
  distributeShiftsOf,
  edgeAlignShiftOf,
  edgeMatchShiftOf,
  insideBoundsOf,
  nestShiftOf,
  pocketBoundsOf,
  pocketOutlineOf,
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

// Distance between two polygons (closest vertex to edge, both ways).
const distance = (a: { x: number; y: number }[], b: { x: number; y: number }[]) => {
  const segDist = (p: any, s: any, e: any) => {
    const dx = e.x - s.x, dy = e.y - s.y;
    const t = Math.max(0, Math.min(1, ((p.x - s.x) * dx + (p.y - s.y) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(p.x - s.x - t * dx, p.y - s.y - t * dy);
  };
  let best = Infinity;
  const one = (P: any[], Q: any[]) => P.forEach((p) => Q.forEach((q, i) => (best = Math.min(best, segDist(p, q, Q[(i + 1) % Q.length])))));
  one(a, b);
  one(b, a);
  return best;
};

describe("cutout placement", () => {
  it("includes clearance and chamfer and follows rotation", () => {
    const b = pocketBoundsOf({ points: rect(100, 20), translation: { x: 10, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 90 } })!;
    expect(b.maxX - b.minX).toBeCloseTo(23, 1);
    expect(b.maxY - b.minY).toBeCloseTo(103, 1);
  });

  it("keeps the pocket inside the stacking lip on solid organizers", () => {
    const solid = { ...defaultGridfinityParams(), xSize: 2, ySize: 1, keepFull: true, includeLip: true };
    expect(insideBoundsOf(solid).minX).toBeCloseTo(-(84 - 0.5) / 2 + 2.6);
    const hollow = { ...solid, keepFull: false };
    expect(insideBoundsOf(hollow).minX).toBeCloseTo(-(84 - 0.5) / 2 + 1.2);
    const item: PlacedCutout = { points: rect(40, 20), cutout: noGrow };
    const left = shiftedCutout(item, edgeAlignShiftOf(pocketBoundsOf(item)!, insideBoundsOf(solid), "left"));
    expect(pocketBoundsOf(left)!.minX).toBeCloseTo(insideBoundsOf(solid).minX, 3);
  });

  it("matches an edge of another cutout", () => {
    const a = pocketBoundsOf({ points: rect(10, 10), cutout: noGrow, translation: { x: 5, y: 7, z: 0 } })!;
    const b = pocketBoundsOf({ points: rect(30, 10), cutout: noGrow, translation: { x: -20, y: 30, z: 0 } })!;
    expect(edgeMatchShiftOf(a, b, "left")).toEqual({ x: -35, y: 0 });
    expect(edgeMatchShiftOf(a, b, "back")).toEqual({ x: 0, y: 23 });
  });

  it("nests turned cutouts to an exact gap between the real outlines", () => {
    const b: PlacedCutout = { points: rect(60, 10), cutout: noGrow, rotation: { x: 0, y: 0, z: 45 } };
    const a: PlacedCutout = { points: rect(60, 10), cutout: noGrow, translation: { x: 80, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 45 } };
    const { shift, nested } = nestShiftOf(pocketOutlineOf(a), pocketOutlineOf(b), 3);
    expect(nested).toBe(true);
    expect(shift.y).toBe(0);
    const moved = shiftedCutout(a, shift);
    expect(distance(pocketOutlineOf(moved), pocketOutlineOf(b))).toBeCloseTo(3, 1);
    // Tighter than bounding boxes would allow.
    expect(pocketBoundsOf(moved)!.minX).toBeLessThan(pocketBoundsOf(b)!.maxX);
  });

  it("slides sideways when the two sit side by side, even if one is much longer", () => {
    // A long pocket on the left, a short one to its right but lower down.
    const long: PlacedCutout = { points: rect(10, 120), cutout: noGrow, translation: { x: 0, y: 0, z: 0 } };
    const short: PlacedCutout = { points: rect(10, 50), cutout: noGrow, translation: { x: 20, y: -30, z: 0 } };
    const { shift } = nestShiftOf(pocketOutlineOf(short), pocketOutlineOf(long), 3);
    expect(shift.y).toBe(0);
    const moved = pocketBoundsOf(shiftedCutout(short, shift))!;
    expect(moved.minX - pocketBoundsOf(long)!.maxX).toBeCloseTo(3, 3);
  });

  it("aligns several to the extreme edge and distributes evenly", () => {
    const bounds = [
      { minX: 0, maxX: 10, minY: 0, maxY: 5 },
      { minX: 14, maxX: 20, minY: 2, maxY: 8 },
      { minX: 40, maxX: 50, minY: -3, maxY: 4 },
    ];
    expect(alignAllShiftsOf(bounds, "front").map((s) => s.y)).toEqual([-3, -5, 0]);
    const result = distributeShiftsOf(bounds, "x")!;
    expect(result.gap).toBeCloseTo(12);
    expect(result.shifts[1].x).toBeCloseTo(8);
  });
});
