import { DrawerParams } from "../drawer/Drawer";
import { BaseplateParams } from "./Baseplate";
import { BaseplateLayout } from "./BaseplateLayout";

export type ClipPosition = {
  x: number;
  y: number;
  // The clip's length runs along X (it crosses a seam that runs along Y).
  alongX: boolean;
};

export const clipsEnabled = (params: BaseplateParams) => params.clips !== false;

// Up to two clips per stretch of seam between two pieces, where the seam
// crosses a wall between cells: the only place with material on both sides.
// One near each end of the stretch; none where it is a single cell long.
export const clipPositionsOf = (layout: BaseplateLayout, drawer: DrawerParams): ClipPosition[] => {
  const { gridSize, xCount, yCount } = drawer;
  const x0 = (-xCount * gridSize) / 2;
  const y0 = (-yCount * gridSize) / 2;
  const { xBounds, yBounds } = layout;
  const crossings = (from: number, to: number) => {
    const first = from + 1;
    const last = to - 1;
    if (last < first) return [];
    return last == first ? [first] : [first, last];
  };
  const result: ClipPosition[] = [];
  xBounds.slice(1, -1).forEach((bx) => {
    for (let iy = 0; iy < yBounds.length - 1; iy++) {
      crossings(yBounds[iy], yBounds[iy + 1]).forEach((j) =>
        result.push({ x: x0 + bx * gridSize, y: y0 + j * gridSize, alongX: true })
      );
    }
  });
  yBounds.slice(1, -1).forEach((by) => {
    for (let ix = 0; ix < xBounds.length - 1; ix++) {
      crossings(xBounds[ix], xBounds[ix + 1]).forEach((i) =>
        result.push({ x: x0 + i * gridSize, y: y0 + by * gridSize, alongX: false })
      );
    }
  });
  return result;
};
