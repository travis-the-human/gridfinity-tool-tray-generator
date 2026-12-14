import { CanvasParams, drawerMarginOf } from "../canvas/Canvas";
import { fitOnBed } from "../gridfinity/BedSplit";
import { BaseplateParams, BaseplateSplitMode } from "./Baseplate";

export type BaseplatePiece = {
  index: number;
  // Cell range, [start, end).
  cellX0: number;
  cellX1: number;
  cellY0: number;
  cellY1: number;
  // Outline in mm, in the canvas frame (origin at the grid centre).
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  widthMm: number;
  depthMm: number;
  // Rounded outside corners: lower-left, lower-right, upper-right, upper-left.
  roundCorners: [boolean, boolean, boolean, boolean];
  fits: boolean;
  rotated: boolean;
};

export type BaseplateLayout = {
  xBounds: number[];
  yBounds: number[];
  pieces: BaseplatePiece[];
  // Margin added around the grid on each side, in mm.
  margin: { x: number; y: number };
  // False when even the smallest pieces do not fit the bed.
  possible: boolean;
};

const sortedInside = (values: number[], count: number) =>
  Array.from(new Set(values.map((it) => Math.round(it))))
    .filter((it) => it > 0 && it < count)
    .sort((a, b) => a - b);

// Splits `count` cells into `parts` runs whose lengths differ by at most one.
export const balancedBounds = (count: number, parts: number): number[] => {
  const result = [0];
  for (let i = 1; i < parts; i++) result.push(Math.round((i * count) / parts));
  result.push(count);
  return result;
};

const marginOf = (canvas: CanvasParams, params: BaseplateParams) =>
  params.fillDrawer ? drawerMarginOf(canvas) : { x: 0, y: 0 };

const piecesFor = (
  xBounds: number[],
  yBounds: number[],
  canvas: CanvasParams,
  params: BaseplateParams
): BaseplatePiece[] => {
  const { gridSize, xCount, yCount } = canvas;
  const margin = marginOf(canvas, params);
  const x0 = (-xCount * gridSize) / 2;
  const y0 = (-yCount * gridSize) / 2;
  const pieces: BaseplatePiece[] = [];
  for (let iy = 0; iy < yBounds.length - 1; iy++) {
    for (let ix = 0; ix < xBounds.length - 1; ix++) {
      const cellX0 = xBounds[ix];
      const cellX1 = xBounds[ix + 1];
      const cellY0 = yBounds[iy];
      const cellY1 = yBounds[iy + 1];
      const left = cellX0 == 0;
      const right = cellX1 == xCount;
      const bottom = cellY0 == 0;
      const top = cellY1 == yCount;
      const minX = x0 + cellX0 * gridSize - (left ? margin.x : 0);
      const maxX = x0 + cellX1 * gridSize + (right ? margin.x : 0);
      const minY = y0 + cellY0 * gridSize - (bottom ? margin.y : 0);
      const maxY = y0 + cellY1 * gridSize + (top ? margin.y : 0);
      const widthMm = maxX - minX;
      const depthMm = maxY - minY;
      pieces.push({
        index: pieces.length,
        cellX0,
        cellX1,
        cellY0,
        cellY1,
        minX,
        maxX,
        minY,
        maxY,
        widthMm,
        depthMm,
        roundCorners: [left && bottom, right && bottom, right && top, left && top],
        ...fitOnBed(widthMm, depthMm, params.bed),
      });
    }
  }
  return pieces;
};

const squareness = (pieces: BaseplatePiece[]) =>
  pieces.reduce(
    (acc, it) =>
      acc + Math.max(it.widthMm, it.depthMm) / Math.max(1, Math.min(it.widthMm, it.depthMm)),
    0
  );

const bedBounds = (canvas: CanvasParams, params: BaseplateParams) => {
  const { xCount, yCount } = canvas;
  let best:
    | { xBounds: number[]; yBounds: number[]; pieces: BaseplatePiece[] }
    | undefined;
  for (let nx = 1; nx <= xCount; nx++) {
    const xBounds = balancedBounds(xCount, nx);
    for (let ny = 1; ny <= yCount; ny++) {
      if (best && nx * ny > best.pieces.length) break;
      const yBounds = balancedBounds(yCount, ny);
      const pieces = piecesFor(xBounds, yBounds, canvas, params);
      if (!pieces.every((it) => it.fits)) continue;
      if (
        !best ||
        pieces.length < best.pieces.length ||
        (pieces.length == best.pieces.length &&
          squareness(pieces) < squareness(best.pieces))
      ) {
        best = { xBounds, yBounds, pieces };
      }
    }
  }
  return best;
};

export const baseplateLayoutOf = (
  canvas: CanvasParams,
  params: BaseplateParams
): BaseplateLayout => {
  const { xCount, yCount } = canvas;
  const margin = marginOf(canvas, params);
  let xBounds = [0, xCount];
  let yBounds = [0, yCount];
  switch (params.splitMode) {
    case BaseplateSplitMode.MANUAL:
      xBounds = [0, ...sortedInside(params.cutsX, xCount), xCount];
      yBounds = [0, ...sortedInside(params.cutsY, yCount), yCount];
      break;
    case BaseplateSplitMode.CELLS:
      xBounds = balancedBounds(
        xCount,
        Math.ceil(xCount / Math.max(1, Math.floor(params.maxCellsX)))
      );
      yBounds = balancedBounds(
        yCount,
        Math.ceil(yCount / Math.max(1, Math.floor(params.maxCellsY)))
      );
      break;
    case BaseplateSplitMode.BED: {
      const best = bedBounds(canvas, params);
      if (best) {
        return { ...best, margin, possible: true };
      }
      // Nothing fits: fall back to single cells and report it.
      xBounds = balancedBounds(xCount, xCount);
      yBounds = balancedBounds(yCount, yCount);
      return {
        xBounds,
        yBounds,
        pieces: piecesFor(xBounds, yBounds, canvas, params),
        margin,
        possible: false,
      };
    }
  }
  return {
    xBounds,
    yBounds,
    pieces: piecesFor(xBounds, yBounds, canvas, params),
    margin,
    possible: true,
  };
};
