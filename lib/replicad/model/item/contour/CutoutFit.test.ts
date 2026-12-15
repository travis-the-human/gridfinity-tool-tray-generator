import { describe, expect, test } from "vitest";
import { cellsNeededFor, fitsOrganizer, outlineSizeOf } from "./CutoutFit";

const options = { gridSize: 42, wallThickness: 1.2, clearance: 0.5, chamfer: 1 };

describe("CutoutFit", () => {
  test("measures the outline", () => {
    expect(outlineSizeOf([{ x: -10, y: 5 }, { x: 30, y: -2 }, { x: 0, y: 20 }])).toEqual({ width: 40, length: 22 });
  });
  test("cells needed include clearance, chamfer and walls", () => {
    // 36 + 3 + 0.5 + 2.4 = 41.9 -> 1 cell; 37 -> 2 cells
    expect(cellsNeededFor({ width: 36, length: 20 }, options)).toEqual({ x: 1, y: 1, rotated: false });
    expect(cellsNeededFor({ width: 37, length: 20 }, options)).toMatchObject({ x: 2, y: 1 });
    // a long tool lying along Y needs 1 x 4, not 4 x 1 rotated
    expect(cellsNeededFor({ width: 30, length: 160 }, options)).toEqual({ x: 1, y: 4, rotated: false });
  });
  test("fits an organizer, possibly turned", () => {
    expect(fitsOrganizer({ width: 150, length: 30 }, 4, 1, options)).toEqual({ fits: true, rotated: false });
    expect(fitsOrganizer({ width: 30, length: 150 }, 4, 1, options)).toEqual({ fits: true, rotated: true });
    expect(fitsOrganizer({ width: 170, length: 30 }, 4, 1, options)).toEqual({ fits: false, rotated: false });
  });
});
