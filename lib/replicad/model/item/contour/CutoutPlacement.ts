import Point from "@/lib/data/Point";
import ContourPoints, { queryContourList } from "@/lib/data/contour/ContourPoints";
import { offsetPolygon } from "@/lib/replicad/draw/PolygonOffset";
import CutoutParams, { defaultCutoutParams } from "./CutoutParams";
import GridfinityParams from "../gridfinity/GridfinityParams";

// Placement helpers for tool cutouts inside their organizer, all in the
// organizer's own frame (origin at its centre, X/Y in mm).

export type Bounds = { minX: number; maxX: number; minY: number; maxY: number };

export type PlacedCutout = {
  points: ContourPoints[];
  cutout?: CutoutParams;
  translation?: { x: number; y: number; z: number };
  rotation?: { x: number; y: number; z: number };
};

// Same as the organizer drawing: the outside is this much smaller than the
// cells it covers.
const ORGANIZER_CLEARANCE = 0.5;

// The pocket's outline at the top of the organizer: the outline plus the
// clearance and the lead-in chamfer, turned and moved like the cutout.
export const pocketBoundsOf = (item: PlacedCutout): Bounds | undefined => {
  if (!item.points || item.points.length == 0) return undefined;
  const { contour } = queryContourList(item.points).findLargestContourOf();
  const params = item.cutout ?? defaultCutoutParams();
  const grow = Math.max(0, params.clearance) + Math.max(0, params.chamfer);
  const outline = grow > 0 ? offsetPolygon(contour.points, grow) : contour.points;
  const angle = ((item.rotation?.z ?? 0) * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const t = item.translation ?? { x: 0, y: 0, z: 0 };
  const bounds = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
  outline.forEach((p: Point) => {
    const x = p.x * cos - p.y * sin + t.x;
    const y = p.x * sin + p.y * cos + t.y;
    bounds.minX = Math.min(bounds.minX, x);
    bounds.maxX = Math.max(bounds.maxX, x);
    bounds.minY = Math.min(bounds.minY, y);
    bounds.maxY = Math.max(bounds.maxY, y);
  });
  return Number.isFinite(bounds.minX) ? bounds : undefined;
};

// The area inside the organizer's walls.
export const insideBoundsOf = (params: GridfinityParams): Bounds => {
  const halfX = (params.xSize * params.gridSize - ORGANIZER_CLEARANCE) / 2 - params.wallThickness;
  const halfY = (params.ySize * params.gridSize - ORGANIZER_CLEARANCE) / 2 - params.wallThickness;
  return { minX: -halfX, maxX: halfX, minY: -halfY, maxY: halfY };
};

export type EdgeSide = "left" | "right" | "front" | "back";

const round = (value: number) => Math.round(value * 1000) / 1000;

// How far to move a cutout so its pocket edge on that side lies against the
// inside of the organizer's wall.
export const edgeAlignShiftOf = (pocket: Bounds, inside: Bounds, side: EdgeSide): Point => {
  switch (side) {
    case "left":
      return { x: round(inside.minX - pocket.minX), y: 0 };
    case "right":
      return { x: round(inside.maxX - pocket.maxX), y: 0 };
    case "front":
      return { x: 0, y: round(inside.minY - pocket.minY) };
    case "back":
      return { x: 0, y: round(inside.maxY - pocket.maxY) };
  }
};

export type AlignAxis = "x" | "y";

const centreOf = (b: Bounds) => ({ x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 });

// Lines the moving cutout's centre up with the target's: "x" gives the same
// X (one in front of the other), "y" the same Y (side by side).
export const centreAlignShiftOf = (moving: Bounds, target: Bounds, axis: AlignAxis): Point => {
  const a = centreOf(moving);
  const b = centreOf(target);
  return axis == "x" ? { x: round(b.x - a.x), y: 0 } : { x: 0, y: round(b.y - a.y) };
};

// Moves the cutout along X or Y, whichever the two are further apart on, so
// the gap between the pockets is `gap`, staying on the side it is on.
export const offsetShiftOf = (moving: Bounds, target: Bounds, gap: number): Point => {
  const a = centreOf(moving);
  const b = centreOf(target);
  const alongX = Math.abs(a.x - b.x) >= Math.abs(a.y - b.y);
  if (alongX) {
    return a.x >= b.x
      ? { x: round(target.maxX + gap - moving.minX), y: 0 }
      : { x: round(target.minX - gap - moving.maxX), y: 0 };
  }
  return a.y >= b.y
    ? { x: 0, y: round(target.maxY + gap - moving.minY) }
    : { x: 0, y: round(target.minY - gap - moving.maxY) };
};

export const shiftedCutout = <T extends PlacedCutout>(item: T, shift: Point): T => {
  const t = item.translation ?? { x: 0, y: 0, z: 0 };
  return { ...item, translation: { ...t, x: round(t.x + shift.x), y: round(t.y + shift.y) } };
};
