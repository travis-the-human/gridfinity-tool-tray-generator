import { describe, expect, test } from "vitest";
import { largestQuadOf } from "./LargestQuad";

describe("largestQuadOf", () => {
  test("picks the 4 corners of a hull with an extra cut corner", () => {
    const hull = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 80 },
      { x: 10, y: 80 },
      { x: 0, y: 70 },
    ];
    const quad = largestQuadOf(hull)!;
    expect(quad).toHaveLength(4);
    expect(quad).toContainEqual({ x: 100, y: 80 });
    expect(quad).toContainEqual({ x: 0, y: 0 });
  });
});
