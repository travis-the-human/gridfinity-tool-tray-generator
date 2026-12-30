import { describe, expect, test } from "vitest";
import { baseplateLayoutOf, balancedBounds } from "./BaseplateLayout";
import { BaseplateSplitMode, defaultBaseplateParams } from "./Baseplate";

const drawer = { depth: 60, gridSize: 42, xCount: 20, yCount: 24 };

describe("baseplateLayoutOf", () => {
  test("balanced bounds differ by at most one cell", () => {
    expect(balancedBounds(20, 3)).toEqual([0, 7, 13, 20]);
    expect(balancedBounds(5, 1)).toEqual([0, 5]);
  });

  test("no split gives one piece with all corners rounded", () => {
    const layout = baseplateLayoutOf(drawer, {
      ...defaultBaseplateParams(),
      splitMode: BaseplateSplitMode.NONE,
      fillDrawer: false,
    });
    expect(layout.pieces).toHaveLength(1);
    expect(layout.pieces[0].widthMm).toBe(840);
    expect(layout.pieces[0].minX).toBe(-420);
    expect(layout.pieces[0].roundCorners).toEqual([true, true, true, true]);
  });

  test("cell limit splits into balanced pieces", () => {
    const layout = baseplateLayoutOf(drawer, {
      ...defaultBaseplateParams(),
      splitMode: BaseplateSplitMode.CELLS,
      maxCellsX: 5,
      maxCellsY: 5,
      fillDrawer: false,
    });
    expect(layout.xBounds).toEqual([0, 5, 10, 15, 20]);
    expect(layout.yBounds).toEqual([0, 5, 10, 14, 19, 24]);
    expect(layout.pieces).toHaveLength(20);
    // Inner pieces have square corners where they meet their neighbours.
    expect(layout.pieces[0].roundCorners).toEqual([true, false, false, false]);
  });

  test("bed split uses the fewest pieces that fit, margin included", () => {
    const layout = baseplateLayoutOf(
      { ...drawer, drawerWidth: 850, drawerLength: 1020 },
      {
        ...defaultBaseplateParams(),
        splitMode: BaseplateSplitMode.BED,
        bed: { width: 220, depth: 220, margin: 5 },
        fillDrawer: true,
      }
    );
    expect(layout.possible).toBe(true);
    expect(layout.margin).toEqual({ x: 5, y: 6 });
    expect(layout.pieces.every((it) => it.fits)).toBe(true);
    // 5 columns of 4 cells (168-173 mm); rows of 5 cells would be 216 mm with the margin, so 6 rows.
    expect(layout.xBounds.length - 1).toBe(5);
    expect(layout.yBounds.length - 1).toBe(6);
    const first = layout.pieces[0];
    expect(first.minX).toBe(-425);
    expect(first.minY).toBe(-510);
  });

  test("manual lines ignore duplicates and out-of-range values", () => {
    const layout = baseplateLayoutOf(drawer, {
      ...defaultBaseplateParams(),
      splitMode: BaseplateSplitMode.MANUAL,
      cutsX: [10, 10, 0, 20, 25],
      cutsY: [12],
      fillDrawer: false,
    });
    expect(layout.xBounds).toEqual([0, 10, 20]);
    expect(layout.yBounds).toEqual([0, 12, 24]);
    expect(layout.pieces).toHaveLength(4);
  });
});

import { isCellFree, movedOrganizerCell } from "../drawer/DrawerLayout";
import { drawerItemOf } from "../drawer/Drawer";
import { gridfinityItemOf } from "../gridfinity/Gridfinity";
import { defaultGridfinityParams } from "../gridfinity/GridfinityParams";

describe("organizer moves", () => {
  const a = gridfinityItemOf({ ...defaultGridfinityParams(), xSize: 2, ySize: 2 }, [], { x: 0, y: 0 });
  const b = gridfinityItemOf({ ...defaultGridfinityParams(), xSize: 1, ySize: 1 }, [], { x: 3, y: 0 });
  const drawer = drawerItemOf({ depth: 60, gridSize: 42, xCount: 5, yCount: 3 }, [a, b]);
  test("moves anywhere on the drawer (onto others it stacks)", () => {
    expect(movedOrganizerCell(drawer, a, 1, 0)).toEqual({ x: 1, y: 0 });
    expect(movedOrganizerCell(drawer, a, 2, 0)).toEqual({ x: 2, y: 0 }); // stacks on b
    expect(movedOrganizerCell(drawer, a, -1, 0)).toBeUndefined(); // off the drawer
    expect(movedOrganizerCell(drawer, a, 0, 1)).toEqual({ x: 0, y: 1 });
    expect(movedOrganizerCell(drawer, a, 0, 2)).toBeUndefined(); // past the top
    expect(isCellFree(drawer, b.params, { x: 4, y: 2 }, b.id)).toBe(true);
  });
});
