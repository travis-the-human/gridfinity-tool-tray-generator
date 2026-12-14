import { describe, expect, test } from "vitest";
import { centerOutlineOnOrigin } from "./CenterOutline";

describe("centerOutlineOnOrigin", () => {
  test("keeps holes in place relative to the outline", () => {
    const outline = { points: [{ x: 10, y: 10 }, { x: 50, y: 10 }, { x: 50, y: 30 }, { x: 10, y: 30 }] };
    const hole = { points: [{ x: 40, y: 15 }, { x: 45, y: 15 }, { x: 45, y: 20 }, { x: 40, y: 20 }] };
    const [o, h] = centerOutlineOnOrigin([outline, hole]);
    expect(o.points[0]).toEqual({ x: -20, y: -10 });
    expect(h.points[0]).toEqual({ x: 10, y: -5 });
  });
});
