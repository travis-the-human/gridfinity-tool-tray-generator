import { describe, expect, test } from "vitest";
import { offsetPolygon, offsetPolygonAll, polygonArea, resampleClosed, perimeterOf } from "./PolygonOffset";

const square = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }];

describe("PolygonOffset", () => {
  test("grows with round corners", () => {
    const grown = offsetPolygon(square, 1);
    // 12x12 square minus the corner squares plus quarter circles
    expect(Math.abs(polygonArea(grown))).toBeCloseTo(100 + 40 + Math.PI, 0);
    expect(Math.sign(polygonArea(grown))).toBe(Math.sign(polygonArea(square)));
  });
  test("shrinks", () => {
    expect(Math.abs(polygonArea(offsetPolygon(square, -1)))).toBeCloseTo(64, 1);
  });
  test("growing closes a narrow notch into a hole", () => {
    // U shape with a 1 mm wide, 8 mm deep slot from the top
    const u = [
      { x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 5.5, y: 10 },
      { x: 5.5, y: 2 }, { x: 4.5, y: 2 }, { x: 4.5, y: 10 }, { x: 0, y: 10 },
    ];
    expect(offsetPolygonAll(u, 1).length).toBe(1); // closes the slot entrance completely
    expect(offsetPolygon(u, 1).length).toBeGreaterThan(4);
  });
  test("resamples evenly", () => {
    const points = resampleClosed(square, 40);
    expect(points.length).toBe(40);
    expect(points[10].x).toBeCloseTo(10);
    expect(points[10].y).toBeCloseTo(0);
    expect(perimeterOf(points)).toBeCloseTo(40);
  });
});
