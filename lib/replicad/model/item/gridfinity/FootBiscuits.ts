import SplitCut, { forSplitCut } from "./SplitCut";

export type FootBiscuitSlot = { x: number; y: number; alongX: boolean };

const EPS = 1e-6;

// A split line through the middle of a row or column of cells (x.5 in grid
// units) cuts each foot in half, so each of those feet can hold a biscuit.
export const isMidCellPosition = (at: number) => Math.abs((((at % 1) + 1) % 1) - 0.5) < EPS;

export const isMidCellCut = (cut: SplitCut) =>
  isMidCellPosition(forSplitCut(cut).isVertical() ? cut.start.x : cut.start.y);

// One slot per whole cell that the split line crosses through the middle, in
// the organizer's frame (centred on the organizer), its length across the seam.
export const footBiscuitSlotsOf = (
  params: { gridSize: number; xSize: number; ySize: number },
  cut: SplitCut
): FootBiscuitSlot[] => {
  const { gridSize, xSize, ySize } = params;
  const vertical = forSplitCut(cut).isVertical();
  const seam = vertical ? cut.start.x : cut.start.y;
  if (!isMidCellPosition(seam)) return [];
  const across = vertical ? xSize : ySize;
  if (Math.floor(seam) + 1 > across + EPS) return [];
  const from = vertical ? cut.start.y : cut.start.x;
  const to = Math.min(vertical ? cut.end.y : cut.end.x, vertical ? ySize : xSize);
  const x0 = (-xSize * gridSize) / 2;
  const y0 = (-ySize * gridSize) / 2;
  const slots: FootBiscuitSlot[] = [];
  for (let k = Math.ceil(from - EPS); k + 1 <= to + EPS; k++) {
    const middle = k + 0.5;
    slots.push(
      vertical
        ? { x: x0 + seam * gridSize, y: y0 + middle * gridSize, alongX: true }
        : { x: x0 + middle * gridSize, y: y0 + seam * gridSize, alongX: false }
    );
  }
  return slots;
};
