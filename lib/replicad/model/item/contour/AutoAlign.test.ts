import { describe, expect, test } from "vitest";
import { alignAngleOf, alignedPointsOf } from "./AutoAlign";
import { outlineSizeOf } from "./CutoutFit";

const rect = (w: number, h: number, angle: number) =>
  [
    { x: -w / 2, y: -h / 2 },
    { x: w / 2, y: -h / 2 },
    { x: w / 2, y: h / 2 },
    { x: -w / 2, y: h / 2 },
  ].map((p) => ({
    x: p.x * Math.cos(angle) - p.y * Math.sin(angle),
    y: p.x * Math.sin(angle) + p.y * Math.cos(angle),
  }));

describe("AutoAlign", () => {
  test("a tilted long rectangle is turned onto X", () => {
    const size = outlineSizeOf(alignedPointsOf(rect(100, 20, 0.4)));
    expect(size.width).toBeCloseTo(100, 3);
    expect(size.length).toBeCloseTo(20, 3);
  });
  test("a rectangle along Y is turned onto X", () => {
    const size = outlineSizeOf(alignedPointsOf(rect(20, 100, 0)));
    expect(size.width).toBeCloseTo(100, 3);
  });
  test("an already straight outline is left alone", () => {
    expect(alignAngleOf(rect(100, 20, 0.002))).toBe(0);
  });
});
