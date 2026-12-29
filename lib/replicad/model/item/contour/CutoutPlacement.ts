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
export const pocketOutlineOf = (item: PlacedCutout): Point[] => {
  if (!item.points || item.points.length == 0) return [];
  const { contour } = queryContourList(item.points).findLargestContourOf();
  const params = item.cutout ?? defaultCutoutParams();
  const grow = Math.max(0, params.clearance) + Math.max(0, params.chamfer);
  const outline = grow > 0 ? offsetPolygon(contour.points, grow) : contour.points;
  const angle = ((item.rotation?.z ?? 0) * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const t = item.translation ?? { x: 0, y: 0, z: 0 };
  return outline.map((p: Point) => ({ x: p.x * cos - p.y * sin + t.x, y: p.x * sin + p.y * cos + t.y }));
};

export const boundsOfPoints = (points: Point[]): Bounds | undefined => {
  const bounds = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
  points.forEach((p) => {
    bounds.minX = Math.min(bounds.minX, p.x);
    bounds.maxX = Math.max(bounds.maxX, p.x);
    bounds.minY = Math.min(bounds.minY, p.y);
    bounds.maxY = Math.max(bounds.maxY, p.y);
  });
  return Number.isFinite(bounds.minX) ? bounds : undefined;
};

export const pocketBoundsOf = (item: PlacedCutout): Bounds | undefined =>
  boundsOfPoints(pocketOutlineOf(item));

// Inner edge of the stacking lip at the organizer's top face, from the
// outside: the standard Gridfinity lip width.
export const LIP_INSET = 2.6;

// How far in from the outside a pocket's top edge may come: the wall, or on
// a solid organizer with a stacking lip, the lip's inner edge, so the lead-in
// chamfer doesn't notch the lip.
export const edgeInsetOf = (params: GridfinityParams) =>
  params.keepFull && params.includeLip !== false
    ? Math.max(params.wallThickness, LIP_INSET)
    : params.wallThickness;

// The area a pocket's top edge must stay inside.
export const insideBoundsOf = (params: GridfinityParams): Bounds => {
  const inset = edgeInsetOf(params);
  const halfX = (params.xSize * params.gridSize - ORGANIZER_CLEARANCE) / 2 - inset;
  const halfY = (params.ySize * params.gridSize - ORGANIZER_CLEARANCE) / 2 - inset;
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

// Moves `moving` along one axis so its edge on `side` is flush with the same
// edge of `reference`.
export const edgeMatchShiftOf = (moving: Bounds, reference: Bounds, side: EdgeSide): Point => {
  switch (side) {
    case "left":
      return { x: round(reference.minX - moving.minX), y: 0 };
    case "right":
      return { x: round(reference.maxX - moving.maxX), y: 0 };
    case "front":
      return { x: 0, y: round(reference.minY - moving.minY) };
    case "back":
      return { x: 0, y: round(reference.maxY - moving.maxY) };
  }
};

type Direction = { axis: "x" | "y"; sign: 1 | -1 };

// Distance a point can travel along `dir` before it meets the polygon's
// boundary (Infinity if it never does).
const rayHit = (p: Point, dir: Direction, polygon: Point[]): number => {
  let best = Infinity;
  const along = dir.axis;
  const across = dir.axis == "x" ? "y" : "x";
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    const lo = Math.min(a[across], b[across]);
    const hi = Math.max(a[across], b[across]);
    if (p[across] < lo || p[across] > hi || hi - lo < 1e-12) continue;
    const t = (p[across] - a[across]) / (b[across] - a[across]);
    const hit = a[along] + t * (b[along] - a[along]);
    const distance = (hit - p[along]) * dir.sign;
    if (distance >= -1e-9 && distance < best) best = Math.max(0, distance);
  }
  return best;
};

// How far `moving` can slide along `dir` before touching `fixed`.
export const slideDistanceOf = (moving: Point[], fixed: Point[], dir: Direction): number => {
  const back: Direction = { axis: dir.axis, sign: dir.sign == 1 ? -1 : 1 };
  let best = Infinity;
  moving.forEach((p) => (best = Math.min(best, rayHit(p, dir, fixed))));
  fixed.forEach((p) => (best = Math.min(best, rayHit(p, back, moving))));
  return best;
};

const shiftPoints = (points: Point[], shift: Point) => points.map((p) => ({ x: p.x + shift.x, y: p.y + shift.y }));

// Which way to slide: across the direction in which the two already sit side
// by side. Pockets whose front-to-back spans overlap are side by side, so
// they move in X (and the other way round). When both spans overlap, the
// smaller overlap is the shorter way out; when neither does, the larger gap.
export const offsetAxisOf = (a: Bounds, b: Bounds): "x" | "y" => {
  const overlapX = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
  const overlapY = Math.min(a.maxY, b.maxY) - Math.max(a.minY, b.minY);
  if (overlapY > 0 && overlapX <= 0) return "x";
  if (overlapX > 0 && overlapY <= 0) return "y";
  if (overlapX > 0 && overlapY > 0) return overlapX <= overlapY ? "x" : "y";
  return -overlapX >= -overlapY ? "x" : "y";
};

// Moves the cutout along X or Y (see offsetAxisOf), staying on the side it
// is on, until the closest points of the two pockets
// are exactly `gap` apart, so shapes can tuck into each other. Falls back to
// edge-to-edge spacing of their bounds when they would slide past each other.
export const nestShiftOf = (
  moving: Point[],
  target: Point[],
  gap: number
): { shift: Point; nested: boolean } => {
  const a = boundsOfPoints(moving)!;
  const b = boundsOfPoints(target)!;
  const ca = { x: (a.minX + a.maxX) / 2, y: (a.minY + a.maxY) / 2 };
  const cb = { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 };
  const axis = offsetAxisOf(a, b);
  const side = (axis == "x" ? ca.x >= cb.x : ca.y >= cb.y) ? 1 : -1;
  const fallback = (): Point =>
    axis == "x"
      ? { x: round(side > 0 ? b.maxX + gap - a.minX : b.minX - gap - a.maxX), y: 0 }
      : { x: 0, y: round(side > 0 ? b.maxY + gap - a.minY : b.minY - gap - a.maxY) };
  const grown = gap > 0 ? offsetPolygon(target, gap) : target;
  const g = boundsOfPoints(grown)!;
  // Start clear of the grown target on the moving cutout's side, then slide in.
  const clear =
    axis == "x"
      ? side > 0
        ? g.maxX + 1 - a.minX
        : g.minX - 1 - a.maxX
      : side > 0
        ? g.maxY + 1 - a.minY
        : g.minY - 1 - a.maxY;
  const start = axis == "x" ? { x: clear, y: 0 } : { x: 0, y: clear };
  const travel = slideDistanceOf(shiftPoints(moving, start), grown, { axis, sign: side > 0 ? -1 : 1 });
  if (!Number.isFinite(travel)) return { shift: fallback(), nested: false };
  const total = clear - side * travel;
  return { shift: axis == "x" ? { x: round(total), y: 0 } : { x: 0, y: round(total) }, nested: true };
};

// Lines several cutouts up on one edge: the extreme one among them is the
// reference (left → leftmost left edge, and so on).
export const alignAllShiftsOf = (bounds: Bounds[], side: EdgeSide): Point[] => {
  const reference: Bounds = {
    minX: Math.min(...bounds.map((b) => b.minX)),
    maxX: Math.max(...bounds.map((b) => b.maxX)),
    minY: Math.min(...bounds.map((b) => b.minY)),
    maxY: Math.max(...bounds.map((b) => b.maxY)),
  };
  return bounds.map((b) => edgeMatchShiftOf(b, reference, side));
};

// Equal edge-to-edge gaps along one axis; the two outermost stay put.
export const distributeShiftsOf = (
  bounds: Bounds[],
  axis: "x" | "y"
): { shifts: Point[]; gap: number } | undefined => {
  if (bounds.length < 3) return undefined;
  const lo = (b: Bounds) => (axis == "x" ? b.minX : b.minY);
  const hi = (b: Bounds) => (axis == "x" ? b.maxX : b.maxY);
  const order = bounds.map((b, i) => i).sort((i, j) => lo(bounds[i]) + hi(bounds[i]) - lo(bounds[j]) - hi(bounds[j]));
  const first = bounds[order[0]];
  const last = bounds[order[order.length - 1]];
  const inner = order.slice(1, -1).reduce((sum, i) => sum + hi(bounds[i]) - lo(bounds[i]), 0);
  const gap = (lo(last) - hi(first) - inner) / (order.length - 1);
  const shifts: Point[] = bounds.map(() => ({ x: 0, y: 0 }));
  let cursor = hi(first) + gap;
  order.slice(1, -1).forEach((i) => {
    const d = round(cursor - lo(bounds[i]));
    shifts[i] = axis == "x" ? { x: d, y: 0 } : { x: 0, y: d };
    cursor += hi(bounds[i]) - lo(bounds[i]) + gap;
  });
  return { shifts, gap: round(gap) };
};

export const shiftedCutout = <T extends PlacedCutout>(item: T, shift: Point): T => {
  const t = item.translation ?? { x: 0, y: 0, z: 0 };
  return { ...item, translation: { ...t, x: round(t.x + shift.x), y: round(t.y + shift.y) } };
};
