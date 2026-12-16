import { describe, expect, test } from "vitest";
import { mergeTargetsOf, mergedOutline } from "./MergeOutlines";
import { polygonArea } from "@/lib/replicad/draw/PolygonOffset";

const rect = (x: number, y: number, w: number, h: number) => ({
  outline: { points: [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }] },
  holes: [],
});

describe("MergeOutlines", () => {
  test("an unticked outline next to a ticked one is merged into it", () => {
    const outlines = [rect(0, 0, 10, 10), rect(11, 0, 10, 10), rect(100, 100, 5, 5)];
    expect(mergeTargetsOf(outlines, [0], 2)).toEqual([undefined, 0, undefined]);
    const merged = mergedOutline(outlines[0], [outlines[1]], 2);
    // Covers both rectangles and the 1 mm gap: about 21 × 10.
    expect(Math.abs(polygonArea(merged.outline.points))).toBeGreaterThan(205);
    expect(Math.abs(polygonArea(merged.outline.points))).toBeLessThan(215);
  });
});
