import Point from "@/lib/data/Point";

// Gridfinity bins are 0.5 mm smaller than their grid footprint.
const BIN_SHRINK = 0.5;

export type OutlineSize = { width: number; length: number };

export const outlineSizeOf = (points: Point[]): OutlineSize => {
  if (points.length == 0) return { width: 0, length: 0 };
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  points.forEach((it) => {
    minX = Math.min(minX, it.x);
    maxX = Math.max(maxX, it.x);
    minY = Math.min(minY, it.y);
    maxY = Math.max(maxY, it.y);
  });
  return { width: maxX - minX, length: maxY - minY };
};

export type FitOptions = {
  gridSize: number;
  wallThickness: number;
  clearance: number;
  chamfer: number;
};

// Smallest organizer (in cells) whose top can hold the outline with its
// clearance and chamfer inside the walls, trying both orientations.
export const cellsNeededFor = (size: OutlineSize, options: FitOptions) => {
  const grow = 2 * (options.clearance + options.chamfer);
  const cellsFor = (mm: number) =>
    Math.max(
      1,
      Math.ceil((mm + grow + BIN_SHRINK + 2 * options.wallThickness) / options.gridSize - 1e-9)
    );
  const straight = { x: cellsFor(size.width), y: cellsFor(size.length), rotated: false };
  const turned = { x: cellsFor(size.length), y: cellsFor(size.width), rotated: true };
  return straight.x * straight.y <= turned.x * turned.y ? straight : turned;
};

// Whether the outline fits an organizer of xSize × ySize cells, as is or
// turned 90°.
export const fitsOrganizer = (
  size: OutlineSize,
  xSize: number,
  ySize: number,
  options: FitOptions
) => {
  const usable = (cells: number) =>
    cells * options.gridSize - BIN_SHRINK - 2 * options.wallThickness;
  const grow = 2 * (options.clearance + options.chamfer);
  const fitsAs = (w: number, l: number) => w + grow <= usable(xSize) && l + grow <= usable(ySize);
  const straight = fitsAs(size.width, size.length);
  const turned = fitsAs(size.length, size.width);
  // When both fit, lie along the organizer's longer side.
  if (straight && turned) {
    const toolAlongX = size.width >= size.length;
    const organizerAlongX = xSize >= ySize;
    return { fits: true, rotated: toolAlongX != organizerAlongX };
  }
  if (straight) return { fits: true, rotated: false };
  if (turned) return { fits: true, rotated: true };
  return { fits: false, rotated: false };
};
