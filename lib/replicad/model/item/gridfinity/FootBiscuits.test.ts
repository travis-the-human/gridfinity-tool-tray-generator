import { describe, expect, it } from "vitest";
import { footBiscuitSlotsOf, isMidCellCut, isMidCellPosition } from "./FootBiscuits";

const params = { gridSize: 42, xSize: 1, ySize: 2 };

describe("foot biscuits", () => {
  it("knows mid-cell positions", () => {
    expect(isMidCellPosition(0.5)).toBe(true);
    expect(isMidCellPosition(2.5)).toBe(true);
    expect(isMidCellPosition(1)).toBe(false);
    expect(isMidCellCut({ start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 2 } })).toBe(true);
    expect(isMidCellCut({ start: { x: 0, y: 1 }, end: { x: 1, y: 1 } })).toBe(false);
  });

  it("puts one slot in each foot of the validated 1x2 test bin", () => {
    const slots = footBiscuitSlotsOf(params, { start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 2 } });
    expect(slots).toEqual([
      { x: 0, y: -21, alongX: true },
      { x: 0, y: 21, alongX: true },
    ]);
  });

  it("puts none on a split along cell boundaries", () => {
    expect(footBiscuitSlotsOf({ gridSize: 42, xSize: 2, ySize: 2 }, { start: { x: 0, y: 1 }, end: { x: 2, y: 1 } })).toEqual([]);
  });

  it("covers only the cells a partial cut crosses", () => {
    const slots = footBiscuitSlotsOf({ gridSize: 42, xSize: 3, ySize: 3 }, { start: { x: 1, y: 1.5 }, end: { x: 3, y: 1.5 } });
    expect(slots).toEqual([
      { x: 0, y: 0, alongX: false },
      { x: 42, y: 0, alongX: false },
    ]);
  });
});
