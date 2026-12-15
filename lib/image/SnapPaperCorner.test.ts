import { describe, expect, test } from "vitest";
import { snapPaperCornerInWindow } from "./SnapPaperCorner";

// 80 x 80 window: wood-coloured background with a white sheet whose
// top-left corner is at (30, 25), the sheet extending to the lower right.
const windowWithCorner = (cornerX: number, cornerY: number, tilt = 0) => {
  const w = 80;
  const h = 80;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const inside = x >= cornerX + tilt * (y - cornerY) && y >= cornerY - tilt * (x - cornerX);
      const p = (y * w + x) * 4;
      if (inside) data.set([235, 232, 228, 255], p);
      else data.set([190, 140, 70, 255], p);
    }
  }
  return { data, w, h };
};

describe("snapPaperCornerInWindow", () => {
  test("finds the sheet corner", () => {
    const { data, w, h } = windowWithCorner(30, 25);
    const corner = snapPaperCornerInWindow(data, w, h, { x: -Math.SQRT1_2, y: -Math.SQRT1_2 })!;
    expect(corner.x).toBeCloseTo(30.5, 0);
    expect(corner.y).toBeCloseTo(25.5, 0);
  });
  test("finds a slightly rotated corner", () => {
    const { data, w, h } = windowWithCorner(40, 30, 0.08);
    const corner = snapPaperCornerInWindow(data, w, h, { x: -Math.SQRT1_2, y: -Math.SQRT1_2 })!;
    expect(Math.abs(corner.x - 40.5)).toBeLessThan(2);
    expect(Math.abs(corner.y - 30.5)).toBeLessThan(2);
  });
  test("gives up on a plain area", () => {
    const data = new Uint8ClampedArray(40 * 40 * 4).fill(230);
    expect(snapPaperCornerInWindow(data, 40, 40, { x: -1, y: 0 })).toBeUndefined();
  });
});
