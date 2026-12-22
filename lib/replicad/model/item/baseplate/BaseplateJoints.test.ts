import { describe, expect, test } from "vitest";
import { clipPositionsOf } from "./BaseplateJoints";

const drawer = { depth: 50, gridSize: 42, xCount: 6, yCount: 4 };
const layout = (xBounds: number[], yBounds: number[]) =>
  ({ xBounds, yBounds, pieces: [], margin: { x: 0, y: 0 }, possible: true }) as any;

describe("clipPositionsOf", () => {
  test("no clips without a seam", () => {
    expect(clipPositionsOf(layout([0, 6], [0, 4]), drawer)).toEqual([]);
  });
  test("two clips on a seam, at the walls nearest its ends", () => {
    const clips = clipPositionsOf(layout([0, 3, 6], [0, 4]), drawer);
    expect(clips).toEqual([
      { x: 0, y: -42, alongX: true },
      { x: 0, y: 42, alongX: true },
    ]);
  });
  test("each stretch of a crossed seam gets its own clips, never at the crossing", () => {
    const clips = clipPositionsOf(layout([0, 3, 6], [0, 2, 4]), drawer);
    expect(clips).toHaveLength(6);
    expect(clips.every((it) => !(it.x == 0 && it.y == 0))).toBe(true);
  });
});
