import { describe, expect, test } from "vitest";
import Point from "@/lib/data/Point";
import {
  applyHomography,
  detectGridFromPoints,
  fitHomography,
  largestCoveredRectangle,
  reduceLattice,
  robustLatticeFit,
  stepCandidates,
} from "./GridLattice";

// Deterministic pseudo-random numbers keep the tests repeatable.
const random = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

type Scene = {
  points: Point[];
  toImage: (i: number, j: number) => Point;
};

// Grid crossings of a 30 x 20 square grid, seen in perspective and rotated.
const scene = ({
  rotation = 0,
  noise = 0.3,
  hole = true,
  distractors = 0,
  across = 30,
  down = 20,
}: {
  rotation?: number;
  noise?: number;
  hole?: boolean;
  distractors?: number;
  across?: number;
  down?: number;
}): Scene => {
  const rnd = random(42);
  const a = (rotation * Math.PI) / 180;
  const toImage = (i: number, j: number) => {
    const x = (i - across / 2) * 40;
    const y = (j - down / 2) * 40;
    const rx = x * Math.cos(a) - y * Math.sin(a);
    const ry = x * Math.sin(a) + y * Math.cos(a);
    const w = 1 + 0.00025 * ry + 0.00012 * rx;
    return { x: 800 + rx / w, y: 600 + ry / w };
  };
  const points: Point[] = [];
  for (let i = 0; i <= across; i++) {
    for (let j = 0; j <= down; j++) {
      if (hole && i > 10 && i < 18 && j > 7 && j < 12) continue;
      const p = toImage(i, j);
      points.push({ x: p.x + (rnd() - 0.5) * noise, y: p.y + (rnd() - 0.5) * noise });
    }
  }
  for (let k = 0; k < distractors; k++) {
    points.push({ x: 200 + rnd() * 1200, y: 150 + rnd() * 900 });
  }
  return { points, toImage };
};

const isCrossing = (s: Scene, p: Point, tolerance = 1) => {
  for (let i = 0; i <= 30; i++)
    for (let j = 0; j <= 20; j++) {
      const q = s.toImage(i, j);
      if (Math.hypot(q.x - p.x, q.y - p.y) < tolerance) return true;
    }
  return false;
};

describe("fitHomography", () => {
  test("recovers an exact projective mapping", () => {
    const s = scene({ noise: 0, hole: false });
    const from: Point[] = [];
    const to: Point[] = [];
    for (let i = 0; i <= 30; i += 5)
      for (let j = 0; j <= 20; j += 5) {
        from.push({ x: i, y: j });
        to.push(s.toImage(i, j));
      }
    const h = fitHomography(from, to)!;
    const p = applyHomography(h, 13.5, 7.25);
    const q = s.toImage(13.5, 7.25);
    expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeLessThan(1e-6);
  });
});

describe("stepCandidates", () => {
  test("finds the grid spacing among the peaks", () => {
    const s = scene({ hole: false });
    const steps = stepCandidates(s.points);
    expect(steps.some((it) => it > 34 && it < 46)).toBe(true);
  });
});

describe("detectGridFromPoints", () => {
  test("finds the whole grid around a hidden region", () => {
    const s = scene({});
    const result = detectGridFromPoints(s.points, 1600, 1200);
    expect(result.found).toBe(true);
    if (!result.found) return;
    expect([result.squaresAcross, result.squaresDown]).toEqual([30, 20]);
    result.corners.forEach((c) => expect(isCrossing(s, c)).toBe(true));
    expect(result.rmsError).toBeLessThan(0.5);
  });

  test("ignores random distractor points", () => {
    const s = scene({ distractors: 300 });
    const result = detectGridFromPoints(s.points, 1600, 1200);
    expect(result.found).toBe(true);
    if (!result.found) return;
    expect([result.squaresAcross, result.squaresDown]).toEqual([30, 20]);
  });

  test("keeps true axes for a grid rotated 40 degrees", () => {
    const s = scene({ rotation: 40, across: 20, down: 20 });
    const result = detectGridFromPoints(s.points, 1600, 1200);
    expect(result.found).toBe(true);
    if (!result.found) return;
    expect([result.squaresAcross, result.squaresDown]).toEqual([20, 20]);
    expect(Math.abs(result.rotation)).toBeGreaterThan(35);
  });

  test("swaps across and down when the grid is rotated 90 degrees", () => {
    const s = scene({ rotation: 90 });
    const result = detectGridFromPoints(s.points, 1600, 1200);
    expect(result.found).toBe(true);
    if (!result.found) return;
    expect([result.squaresAcross, result.squaresDown]).toEqual([20, 30]);
  });

  test("reports no grid for scattered points", () => {
    const rnd = random(3);
    const points = Array.from({ length: 400 }, () => ({ x: rnd() * 1600, y: rnd() * 1200 }));
    expect(detectGridFromPoints(points, 1600, 1200).found).toBe(false);
  });
});

describe("reduceLattice", () => {
  test("replaces a diagonal axis with the true one", () => {
    const s = scene({ noise: 0, hole: false });
    // Lattice labelled with axes (1,0) and (1,1): a skewed but valid labelling.
    const skewed = [];
    for (let i = 0; i <= 30; i++)
      for (let j = 0; j <= 20; j++) skewed.push({ i: i - j, j, point: s.toImage(i, j) });
    const fit = robustLatticeFit(skewed)!;
    const reduced = reduceLattice(fit);
    const refit = robustLatticeFit(reduced)!;
    const rectangle = largestCoveredRectangle(refit.inliers)!;
    const spans = [rectangle.i2 - rectangle.i1, rectangle.j2 - rectangle.j1].sort((a, b) => a - b);
    expect(spans).toEqual([20, 30]);
  });
});

describe("largestCoveredRectangle", () => {
  test("requires detected corners and covered edges", () => {
    const inliers = [];
    for (let i = 0; i <= 10; i++)
      for (let j = 0; j <= 6; j++) {
        if (i == 10 && j == 6) continue;
        inliers.push({ i, j, point: { x: i, y: j } });
      }
    const rectangle = largestCoveredRectangle(inliers)!;
    expect(rectangle.i2 - rectangle.i1 + (rectangle.j2 - rectangle.j1)).toBe(15);
  });
});
