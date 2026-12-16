import { describe, expect, test } from "vitest";
import {
  counterClockwise,
  densifyClosed,
  outwardNormals,
  selfIntersects,
  simplifyClosed,
  widenedOutline,
} from "./ChamferOutline";

const square = (size: number) => [
  { x: 0, y: 0 },
  { x: size, y: 0 },
  { x: size, y: size },
  { x: 0, y: size },
];

// A "U" with a narrow slot (2 mm wide, 30 mm deep) cut into the top.
const slotted = () =>
  counterClockwise([
    { x: 0, y: 0 },
    { x: 40, y: 0 },
    { x: 40, y: 40 },
    { x: 21, y: 40 },
    { x: 21, y: 10 },
    { x: 19, y: 10 },
    { x: 19, y: 40 },
    { x: 0, y: 40 },
  ]);

describe("ChamferOutline", () => {
  test("simplify keeps corners and drops collinear points", () => {
    const dense = densifyClosed(square(10), 0.5);
    expect(dense.length).toBeGreaterThan(70);
    const simple = simplifyClosed(dense, 0.01);
    expect(simple.length).toBe(4);
  });

  test("widened square grows by the distance on straight edges", () => {
    const base = counterClockwise(densifyClosed(square(10), 1));
    const top = widenedOutline(base, outwardNormals(base, 0.4), 1)!;
    const xs = top.map((it) => it.x);
    expect(Math.max(...xs)).toBeCloseTo(11, 1);
    expect(Math.min(...xs)).toBeCloseTo(-1, 1);
    expect(top.length).toBe(base.length);
    expect(selfIntersects(top)).toBe(false);
  });

  test("a narrow slot is not closed by the widened outline", () => {
    const base = densifyClosed(slotted(), 1);
    const top = widenedOutline(base, outwardNormals(base, 1.5), 3)!;
    expect(top).toBeDefined();
    expect(selfIntersects(top)).toBe(false);
    // Points inside the slot stay inside it (x between 19 and 21).
    base.forEach((it, i) => {
      if (it.y > 15 && it.y < 35 && it.x > 18.9 && it.x < 21.1) {
        expect(top[i].x).toBeGreaterThan(19);
        expect(top[i].x).toBeLessThan(21);
      }
    });
  });

  test("self intersection is detected", () => {
    expect(
      selfIntersects([
        { x: 0, y: 0 },
        { x: 10, y: 10 },
        { x: 10, y: 0 },
        { x: 0, y: 10 },
      ])
    ).toBe(true);
  });
});
