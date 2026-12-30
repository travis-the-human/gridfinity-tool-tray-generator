import { describe, expect, test } from "vitest";
import { fitOnBed, piecesOfCuts, planBedSplit } from "./BedSplit";
import SplitCut from "./SplitCut";

type Bounds = { minX: number; maxX: number; minY: number; maxY: number };

// Mirrors the bounds bookkeeping in CutModel.ts without needing OpenCascade,
// throwing exactly when CutModel would fail to find a piece for a cut.
const cutModelBounds = (
  xSize: number,
  ySize: number,
  cuts: SplitCut[]
): Bounds[] => {
  let pieces: Bounds[] = [{ minX: 0, maxX: xSize, minY: 0, maxY: ySize }];
  const inside = (b: Bounds, x: number, y: number) =>
    b.minX <= x && b.maxX >= x && b.minY <= y && b.maxY >= y;
  cuts.forEach((cut) => {
    const piece = pieces.find(
      (it) =>
        inside(it, cut.start.x, cut.start.y) && inside(it, cut.end.x, cut.end.y)
    );
    if (!piece) throw Error("Model not found for cut!");
    const vertical = cut.start.x == cut.end.x;
    pieces = [
      ...pieces.filter((it) => it != piece),
      vertical ? { ...piece, maxX: cut.start.x } : { ...piece, maxY: cut.start.y },
      vertical ? { ...piece, minX: cut.start.x } : { ...piece, minY: cut.start.y },
    ];
  });
  return pieces;
};


const bed = (width: number, depth: number, margin = 0) => ({
  width,
  depth,
  margin,
});

describe("fitOnBed", () => {
  test("fits without rotation", () => {
    expect(fitOnBed(200, 100, bed(220, 220))).toEqual({
      fits: true,
      rotated: false,
    });
  });
  test("fits when rotated", () => {
    expect(fitOnBed(100, 300, bed(350, 120))).toEqual({
      fits: true,
      rotated: true,
    });
  });
  test("respects margin", () => {
    expect(fitOnBed(215, 100, bed(220, 220, 5)).fits).toBe(false);
  });
});

describe("planBedSplit", () => {
  test("no cuts when the bin already fits", () => {
    const plan = planBedSplit(5, 5, 42, bed(220, 220));
    expect(plan.possible).toBe(true);
    expect(plan.cuts).toEqual([]);
    expect(plan.pieces).toHaveLength(1);
  });

  test("splits a 10x2 bin on a 220 bed into two 5x2 halves", () => {
    const plan = planBedSplit(10, 2, 42, bed(220, 220));
    expect(plan.columns).toEqual([5, 5]);
    expect(plan.rows).toEqual([2]);
    expect(plan.cuts).toEqual([{ start: { x: 5, y: 0 }, end: { x: 5, y: 2 } }]);
  });

  test("splits both directions and keeps pieces balanced", () => {
    const plan = planBedSplit(8, 7, 42, bed(180, 180));
    // 180 mm bed holds 4 cells (168 mm) but not 5 (210 mm)
    expect(plan.possible).toBe(true);
    expect(plan.columns).toEqual([4, 4]);
    expect(plan.rows).toEqual([4, 3]);
    expect(plan.pieces).toHaveLength(4);
    expect(plan.pieces.every((it) => it.fits)).toBe(true);
  });

  test("uses rotation to reduce piece count", () => {
    // 7 cells = 294 mm only fits along the 300 mm axis
    const plan = planBedSplit(7, 2, 42, bed(100, 300));
    expect(plan.pieces).toHaveLength(1);
    expect(plan.pieces[0].rotated).toBe(true);
  });

  test("reports impossible when a single cell exceeds the bed", () => {
    const plan = planBedSplit(3, 3, 42, bed(30, 30));
    expect(plan.possible).toBe(false);
  });

  test("handles half-cell bin sizes", () => {
    const plan = planBedSplit(6.5, 1, 42, bed(180, 180));
    expect(plan.possible).toBe(true);
    expect(plan.columns.reduce((a, b) => a + b, 0)).toBeCloseTo(6.5);
    plan.cuts.forEach((cut) => expect(Number.isInteger(cut.start.x)).toBe(true));
  });

  test("cut order is valid for CutModel (each cut inside one piece)", () => {
    const plan = planBedSplit(12, 9, 42, bed(180, 180));
    expect(() => cutModelBounds(12, 9, plan.cuts)).not.toThrow();
    expect(cutModelBounds(12, 9, plan.cuts)).toHaveLength(plan.pieces.length);
  });
});

describe("piecesOfCuts", () => {
  test("matches the plan pieces", () => {
    const b = bed(180, 180);
    const plan = planBedSplit(8, 7, 42, b);
    const pieces = piecesOfCuts(8, 7, 42, plan.cuts, b);
    expect(pieces).toHaveLength(plan.pieces.length);
    expect(pieces.every((it) => it.fits)).toBe(true);
  });

  test("flags a manual split that is still too large", () => {
    const pieces = piecesOfCuts(
      10,
      2,
      42,
      [{ start: { x: 7, y: 0 }, end: { x: 7, y: 2 } }],
      bed(220, 220)
    );
    expect(pieces.map((it) => it.fits)).toEqual([false, true]);
  });
});

describe("mid-cell auto split", () => {
  test("prefers a split through the middle of cells when it fits as well", () => {
    const plan = planBedSplit(4, 1, 42, { width: 120, depth: 120, margin: 5 }, true);
    expect(plan.possible).toBe(true);
    expect(plan.cuts.length).toBe(1);
    expect(plan.cuts[0].start.x % 1).toBe(0.5);
  });
  test("keeps cell boundaries when a mid-cell split would not fit", () => {
    const plan = planBedSplit(4, 1, 42, { width: 94, depth: 94, margin: 5 }, true);
    expect(plan.cuts.every((it) => it.start.x % 1 == 0)).toBe(true);
  });
});
