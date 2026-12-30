import SplitCut from "./SplitCut";

export type PrinterBed = {
  width: number;
  depth: number;
  margin: number;
};

export type SplitPiece = {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  widthMm: number;
  depthMm: number;
  fits: boolean;
  rotated: boolean;
};

export type BedSplitPlan = {
  cuts: SplitCut[];
  pieces: SplitPiece[];
  columns: number[];
  rows: number[];
  possible: boolean;
};


export const defaultPrinterBed = (): PrinterBed => ({
  width: 220,
  depth: 220,
  margin: 5,
});

// Uses the nominal grid size: bins are a fraction of a millimetre smaller,
// and the stacking lip and split faces make the exact value vary, so this
// stays on the safe side.
const pieceSizeMm = (cells: number, gridSize: number) => cells * gridSize;

export const fitOnBed = (
  widthMm: number,
  depthMm: number,
  bed: PrinterBed
): { fits: boolean; rotated: boolean } => {
  const maxW = bed.width - 2 * bed.margin;
  const maxD = bed.depth - 2 * bed.margin;
  if (widthMm <= maxW && depthMm <= maxD) {
    return { fits: true, rotated: false };
  }
  if (widthMm <= maxD && depthMm <= maxW) {
    return { fits: true, rotated: true };
  }
  return { fits: false, rotated: false };
};

const boundariesOf = (total: number, parts: number): number[] => {
  const whole = Math.floor(total);
  const result = [0];
  for (let i = 1; i < parts; i++) {
    result.push(Math.round((i * whole) / parts));
  }
  result.push(total);
  return result;
};

const isValidSplit = (bounds: number[]) =>
  bounds.every((it, i) => i == 0 || it > bounds[i - 1]);

const spansOf = (bounds: number[]) =>
  bounds.slice(1).map((it, i) => it - bounds[i]);

const piecesOf = (
  xBounds: number[],
  yBounds: number[],
  gridSize: number,
  bed: PrinterBed
): SplitPiece[] => {
  const pieces: SplitPiece[] = [];
  for (let xi = 0; xi < xBounds.length - 1; xi++) {
    for (let yi = 0; yi < yBounds.length - 1; yi++) {
      const minX = xBounds[xi];
      const maxX = xBounds[xi + 1];
      const minY = yBounds[yi];
      const maxY = yBounds[yi + 1];
      const widthMm = pieceSizeMm(maxX - minX, gridSize);
      const depthMm = pieceSizeMm(maxY - minY, gridSize);
      pieces.push({
        minX,
        maxX,
        minY,
        maxY,
        widthMm,
        depthMm,
        ...fitOnBed(widthMm, depthMm, bed),
      });
    }
  }
  return pieces;
};

// Vertical cuts span the full depth first, then each column is cut
// horizontally, so every cut lies inside exactly one existing piece, which
// is what CutModel requires.
const cutsOf = (xBounds: number[], yBounds: number[]): SplitCut[] => {
  const ySize = yBounds[yBounds.length - 1];
  const cuts: SplitCut[] = [];
  xBounds.slice(1, -1).forEach((x) => {
    cuts.push({ start: { x, y: 0 }, end: { x, y: ySize } });
  });
  for (let xi = 0; xi < xBounds.length - 1; xi++) {
    yBounds.slice(1, -1).forEach((y) => {
      cuts.push({
        start: { x: xBounds[xi], y },
        end: { x: xBounds[xi + 1], y },
      });
    });
  }
  return cuts;
};

const squareness = (pieces: SplitPiece[]) =>
  pieces.reduce(
    (acc, it) =>
      acc +
      Math.max(it.widthMm, it.depthMm) / Math.max(1, Math.min(it.widthMm, it.depthMm)),
    0
  );

// The same split with every inner line moved half a cell, so it runs through
// the middle of cells (where foot biscuits can join the pieces).
const shiftedBy = (bounds: number[], shift: number) =>
  bounds.map((it, i) => (i == 0 || i == bounds.length - 1 ? it : it + shift));

const variantsOf = (bounds: number[], total: number, midCell: boolean): number[][] => {
  if (!midCell || bounds.length <= 2) return [bounds];
  return [-0.5, 0.5]
    .map((shift) => shiftedBy(bounds, shift))
    .filter((it) => isValidSplit(it) && it.every((b, i) => i == 0 || i == it.length - 1 || (b > 0 && b + 0.5 <= total)))
    .concat([bounds]);
};

const midCellCount = (bounds: number[]) => bounds.slice(1, -1).filter((it) => it % 1 != 0).length;

// `midCell`: prefer splits through the middle of cells when they fit as well,
// since those get foot biscuits (and work for hollow bins).
export const planBedSplit = (
  xSize: number,
  ySize: number,
  gridSize: number,
  bed: PrinterBed,
  midCell = false
): BedSplitPlan => {
  const maxX = Math.max(1, Math.floor(xSize));
  const maxY = Math.max(1, Math.floor(ySize));

  let best: { xBounds: number[]; yBounds: number[]; pieces: SplitPiece[] } | undefined;
  const midOf = (it: { xBounds: number[]; yBounds: number[] }) => midCellCount(it.xBounds) + midCellCount(it.yBounds);

  for (let nx = 1; nx <= maxX; nx++) {
    const plainX = boundariesOf(xSize, nx);
    if (!isValidSplit(plainX)) continue;
    for (const xBounds of variantsOf(plainX, xSize, midCell)) {
      for (let ny = 1; ny <= maxY; ny++) {
        const plainY = boundariesOf(ySize, ny);
        if (!isValidSplit(plainY)) continue;
        for (const yBounds of variantsOf(plainY, ySize, midCell)) {
          const pieces = piecesOf(xBounds, yBounds, gridSize, bed);
          if (!pieces.every((it) => it.fits)) continue;
          const candidate = { xBounds, yBounds, pieces };
          if (
            !best ||
            pieces.length < best.pieces.length ||
            (pieces.length == best.pieces.length &&
              (midOf(candidate) > midOf(best) ||
                (midOf(candidate) == midOf(best) && squareness(pieces) < squareness(best.pieces))))
          ) {
            best = candidate;
          }
        }
      }
    }
  }

  if (!best) {
    const xBounds = boundariesOf(xSize, maxX);
    const yBounds = boundariesOf(ySize, maxY);
    return {
      cuts: cutsOf(xBounds, yBounds),
      pieces: piecesOf(xBounds, yBounds, gridSize, bed),
      columns: spansOf(xBounds),
      rows: spansOf(yBounds),
      possible: false,
    };
  }

  return {
    cuts: cutsOf(best.xBounds, best.yBounds),
    pieces: best.pieces,
    columns: spansOf(best.xBounds),
    rows: spansOf(best.yBounds),
    possible: true,
  };
};

const sortedUnique = (values: number[]) =>
  Array.from(new Set(values)).sort((a, b) => a - b);

// Derives the rectangular pieces produced by an arbitrary list of guillotine
// cuts, so manually drawn splits can be checked against the bed as well.
export const piecesOfCuts = (
  xSize: number,
  ySize: number,
  gridSize: number,
  cuts: SplitCut[],
  bed: PrinterBed
): SplitPiece[] => {
  type Bounds = { minX: number; maxX: number; minY: number; maxY: number };
  let pieces: Bounds[] = [{ minX: 0, maxX: xSize, minY: 0, maxY: ySize }];
  const inside = (b: Bounds, x: number, y: number) =>
    b.minX <= x && b.maxX >= x && b.minY <= y && b.maxY >= y;

  cuts.forEach((cut) => {
    const piece = pieces.find(
      (it) =>
        inside(it, cut.start.x, cut.start.y) && inside(it, cut.end.x, cut.end.y)
    );
    if (!piece) return;
    const vertical = cut.start.x == cut.end.x;
    const split: Bounds[] = vertical
      ? [
          { ...piece, maxX: cut.start.x },
          { ...piece, minX: cut.start.x },
        ]
      : [
          { ...piece, maxY: cut.start.y },
          { ...piece, minY: cut.start.y },
        ];
    pieces = [...pieces.filter((it) => it != piece), ...split];
  });

  return pieces
    .sort((a, b) => a.minX - b.minX || a.minY - b.minY)
    .map((it) => {
      const widthMm = pieceSizeMm(it.maxX - it.minX, gridSize);
      const depthMm = pieceSizeMm(it.maxY - it.minY, gridSize);
      return { ...it, widthMm, depthMm, ...fitOnBed(widthMm, depthMm, bed) };
    });
};

export const sortedCutPositions = (cuts: SplitCut[]) => ({
  x: sortedUnique(cuts.filter((it) => it.start.x == it.end.x).map((it) => it.start.x)),
  y: sortedUnique(cuts.filter((it) => it.start.y == it.end.y).map((it) => it.start.y)),
});
