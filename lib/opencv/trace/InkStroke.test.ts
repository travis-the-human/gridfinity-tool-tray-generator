import { describe, expect, test } from "vitest";
import {
  InkTool,
  isEraseStroke,
  isLineStroke,
  simplifyPath,
  strokeAt,
  strokePointsOf,
  withEndpointMoved,
} from "./InkStroke";

describe("InkStroke", () => {
  test("old two-point strokes still read", () => {
    const old = { a: { x: 0.1, y: 0.1 }, b: { x: 0.2, y: 0.3 }, width: 2 };
    expect(strokePointsOf(old)).toEqual([old.a, old.b]);
    expect(isLineStroke(old)).toBe(true);
    expect(isEraseStroke({ ...old, erase: true })).toBe(true);
    expect(isLineStroke({ ...old, erase: true })).toBe(false);
  });

  test("moving an endpoint keeps the other end", () => {
    const line = { kind: InkTool.LINE, points: [{ x: 0, y: 0 }, { x: 1, y: 1 }], width: 2 };
    expect(strokePointsOf(withEndpointMoved(line, 1, { x: 0.5, y: 0.2 }))).toEqual([
      { x: 0, y: 0 },
      { x: 0.5, y: 0.2 },
    ]);
  });

  test("simplify drops points on a straight run and keeps corners", () => {
    const pts = [0, 0.1, 0.2, 0.3, 0.4, 0.5].map((x) => ({ x, y: 0 }));
    pts.push({ x: 0.5, y: 0.5 });
    expect(simplifyPath(pts, 0.001)).toEqual([{ x: 0, y: 0 }, { x: 0.5, y: 0 }, { x: 0.5, y: 0.5 }]);
  });

  test("finds the stroke under a point", () => {
    const strokes = [
      { kind: InkTool.PENCIL, points: [{ x: 0, y: 0.5 }, { x: 1, y: 0.5 }], width: 2 },
      { kind: InkTool.ERASER, points: [{ x: 0.5, y: 0 }, { x: 0.5, y: 1 }], width: 2 },
    ];
    expect(strokeAt(strokes, { x: 0.2, y: 0.505 }, 1, () => 0.01)).toBe(0);
    expect(strokeAt(strokes, { x: 0.5, y: 0.5 }, 1, () => 0.01)).toBe(1);
    expect(strokeAt(strokes, { x: 0.2, y: 0.2 }, 1, () => 0.01)).toBeUndefined();
  });
});
