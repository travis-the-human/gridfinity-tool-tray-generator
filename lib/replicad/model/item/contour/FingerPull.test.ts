import { describe, expect, test } from "vitest";
import { nearestPositionOn, pullPlacementOf } from "./FingerPull";

// 100 x 40 rectangle, counter-clockwise from the lower left.
const ccw = [
  { x: 0, y: 0 },
  { x: 100, y: 0 },
  { x: 100, y: 40 },
  { x: 0, y: 40 },
];
const cw = [...ccw].reverse();

describe("finger pull placement", () => {
  test("normal points outwards for either winding", () => {
    // 1/8 of the way round = middle of the bottom edge (perimeter 280, at 35... )
    const bottom = pullPlacementOf(ccw, 50 / 280);
    expect(bottom.edge.x).toBeCloseTo(50);
    expect(bottom.edge.y).toBeCloseTo(0);
    expect(bottom.normal.y).toBeCloseTo(-1);
    const right = pullPlacementOf(ccw, 120 / 280);
    expect(right.normal.x).toBeCloseTo(1);
    const topFromCw = pullPlacementOf(cw, 50 / 280);
    expect(topFromCw.edge.y).toBeCloseTo(40);
    expect(topFromCw.normal.y).toBeCloseTo(1);
  });

  test("nearest position on the outline", () => {
    const hit = nearestPositionOn(ccw, { x: 103, y: 20 });
    expect(hit.position).toBeCloseTo(120 / 280);
    expect(hit.distance).toBeCloseTo(3);
  });
});
