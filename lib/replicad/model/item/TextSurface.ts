import Point from "@/lib/data/Point";
import { queryContourList } from "@/lib/data/contour/ContourPoints";
import { zoneIndexAt } from "@/lib/data/contour/ToolZones";
import { offsetPolygon } from "@/lib/replicad/draw/PolygonOffset";
import Item from "../Item";
import ItemType from "../ItemType";
import Gridfinity, { isHollowOrganizer, organizerTopOf } from "./gridfinity/Gridfinity";
import { defaultCutoutParams } from "./contour/CutoutParams";
import PrimitiveType from "./PrimitiveType";
import { worldChildrenOf } from "./GroupFrames";

// Where text sits on an organizer: on its top face, or on the floor of a
// tool cutout. It snaps to the lowest surface under its centre point.

type TextLike = {
  text: string;
  fontSize: number;
  bold?: boolean;
  translation?: { x: number; y: number; z: number };
  rotation?: { x: number; y: number; z: number };
};

// Estimated outline of the text, in the organizer's frame. Text is drawn from
// its left end on the baseline; letters average about 0.6 of the font size
// wide (bold a little more), and capitals reach about 0.72 of it.
export const textFootprintOf = (text: TextLike): Point[] => {
  const width = Math.max(1, (text.text || " ").length) * text.fontSize * (text.bold ? 0.66 : 0.6);
  const height = text.fontSize * 0.72;
  const angle = ((text.rotation?.z ?? 0) * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const t = text.translation ?? { x: 0, y: 0, z: 0 };
  return [
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: width, y: height },
    { x: 0, y: height },
  ].map((p) => ({ x: p.x * cos - p.y * sin + t.x, y: p.x * sin + p.y * cos + t.y }));
};

export const textCentreOf = (text: TextLike): Point => {
  const corners = textFootprintOf(text);
  return {
    x: corners.reduce((sum, p) => sum + p.x, 0) / corners.length,
    y: corners.reduce((sum, p) => sum + p.y, 0) / corners.length,
  };
};

export const pointInPolygon = (point: Point, polygon: Point[]): boolean => {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i];
    const b = polygon[j];
    if (a.y > point.y != b.y > point.y && point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }
  return inside;
};

type CutoutLike = Item & {
  points?: any[];
  cutout?: { clearance: number };
  height: number;
  zones?: any;
};

// Cached pocket outlines (outline + clearance, holes shrunk), in the
// cutout's own frame, keyed by the points array and clearance.
const outlineCache = new WeakMap<object, { clearance: number; outer: Point[]; holes: Point[][] }>();
const pocketOutlinesOf = (cutout: CutoutLike) => {
  const points = cutout.points as any[];
  const clearance = Math.max(0, cutout.cutout?.clearance ?? defaultCutoutParams().clearance);
  const cached = outlineCache.get(points);
  if (cached && cached.clearance == clearance) return cached;
  const { contour } = queryContourList(points).findLargestContourOf();
  const outer = clearance > 0 ? offsetPolygon(contour.points, clearance) : contour.points;
  const holes = points
    .filter((it) => it != contour)
    .map((it) => (clearance > 0 ? offsetPolygon(it.points, -clearance) : it.points))
    .filter((it: Point[]) => it.length >= 3);
  const result = { clearance, outer, holes };
  outlineCache.set(points, result);
  return result;
};

// Height of the surface at a point of the organizer: the top face, or the
// floor of the deepest tool cutout pocket there (its depth zone included,
// never below the organizer's floor limit).
export const surfaceHeightAt = (organizer: Item & Gridfinity, point: Point): number => {
  const top = organizerTopOf(organizer);
  if (isHollowOrganizer(organizer)) return top;
  const floor = Math.max(0, organizer.params.wallThickness ?? 0);
  let lowest = top;
  worldChildrenOf(organizer).forEach((child) => {
    if (child.type == ItemType.Primitive) {
      const shapeFloor = primitiveFloorAt(child as any, point, top);
      if (shapeFloor != undefined) lowest = Math.min(lowest, Math.max(floor, shapeFloor));
      return;
    }
    if (child.type != ItemType.Contour) return;
    const cutout = child as CutoutLike;
    if (!cutout.points || cutout.points.length == 0) return;
    const t = cutout.translation ?? { x: 0, y: 0, z: top };
    const angle = (-(cutout.rotation?.z ?? 0) * Math.PI) / 180;
    const dx = point.x - t.x;
    const dy = point.y - t.y;
    const local = { x: dx * Math.cos(angle) - dy * Math.sin(angle), y: dx * Math.sin(angle) + dy * Math.cos(angle) };
    const { outer, holes } = pocketOutlinesOf(cutout);
    if (!pointInPolygon(local, outer) || holes.some((hole) => pointInPolygon(local, hole))) return;
    const zones = cutout.zones;
    const depth =
      zones && zones.lines?.length > 0
        ? zones.depths[zoneIndexAt(zones, local)] ?? cutout.height
        : zones?.depths?.[0] ?? cutout.height;
    lowest = Math.min(lowest, Math.max(floor, t.z - depth));
  });
  return lowest;
};

// Floor of a box or cylinder shape that opens at the top (such as a Create
// pocket), if the point lies inside it.
const primitiveFloorAt = (shape: Item & { params: any }, point: Point, top: number): number | undefined => {
  const params = shape.params;
  if (params?.type != PrimitiveType.BOX && params?.type != PrimitiveType.CYLINDER) return undefined;
  const t = shape.translation ?? { x: 0, y: 0, z: 0 };
  if (t.z + params.height < top - 0.01) return undefined;
  const angle = (-(shape.rotation?.z ?? 0) * Math.PI) / 180;
  const dx = point.x - t.x;
  const dy = point.y - t.y;
  const x = dx * Math.cos(angle) - dy * Math.sin(angle);
  const y = dx * Math.sin(angle) + dy * Math.cos(angle);
  if (params.type == PrimitiveType.CYLINDER) return Math.hypot(x, y) <= params.radius ? t.z : undefined;
  const hx = params.width / 2;
  const hy = params.length / 2;
  if (Math.abs(x) > hx || Math.abs(y) > hy) return undefined;
  const r = Math.min(params.cornerRadius ?? 0, hx, hy);
  const cx = Math.abs(x) - (hx - r);
  const cy = Math.abs(y) - (hy - r);
  if (r > 0 && cx > 0 && cy > 0 && Math.hypot(cx, cy) > r) return undefined;
  return t.z;
};

export type TextSurface = {
  // Height the text sits at (its baseline plane).
  z: number;
  onFloor: boolean;
  // Part of the text lies over another height.
  spans: boolean;
};

// The surface under the text's centre, and whether the whole text lies on it
// (checked on a grid of points over its estimated outline).
export const textSurfaceOf = (organizer: Item & Gridfinity, text: TextLike): TextSurface => {
  const top = organizerTopOf(organizer);
  const z = surfaceHeightAt(organizer, textCentreOf(text));
  const [a, b, , d] = textFootprintOf(text);
  let spans = false;
  for (let i = 0; i <= 6 && !spans; i++) {
    for (let j = 0; j <= 2 && !spans; j++) {
      const u = i / 6;
      const v = j / 2;
      const p = { x: a.x + (b.x - a.x) * u + (d.x - a.x) * v, y: a.y + (b.y - a.y) * u + (d.y - a.y) * v };
      if (Math.abs(surfaceHeightAt(organizer, p) - z) > 0.01) spans = true;
    }
  }
  return { z, onFloor: z < top - 0.01, spans };
};

export type PocketArea = { minX: number; maxX: number; minY: number; maxY: number };

// Bounds (in the organizer's frame) of the deepest pocket under a point: a
// tool cutout's outline with its clearance, or a box/cylinder pocket.
export const pocketUnder = (organizer: Item & Gridfinity, point: Point): PocketArea | undefined =>
  pocketItemUnder(organizer, point)?.area;

// The deepest tool pocket or bonus pocket under a point, with its bounds.
export const pocketItemUnder = (
  organizer: Item & Gridfinity,
  point: Point
): { item: Item; area: PocketArea } | undefined => {
  const top = organizerTopOf(organizer);
  let best: { z: number; area: PocketArea; item: Item } | undefined;
  let current: Item;
  const consider = (z: number, corners: Point[]) => {
    const area = {
      minX: Math.min(...corners.map((p) => p.x)),
      maxX: Math.max(...corners.map((p) => p.x)),
      minY: Math.min(...corners.map((p) => p.y)),
      maxY: Math.max(...corners.map((p) => p.y)),
    };
    if (!best || z < best.z) best = { z, area, item: current };
  };
  worldChildrenOf(organizer).forEach((child) => {
    current = child;
    const t = child.translation ?? { x: 0, y: 0, z: top };
    const angle = ((child.rotation?.z ?? 0) * Math.PI) / 180;
    const toWorld = (p: Point) => ({
      x: t.x + p.x * Math.cos(angle) - p.y * Math.sin(angle),
      y: t.y + p.x * Math.sin(angle) + p.y * Math.cos(angle),
    });
    if (child.type == ItemType.Primitive) {
      const z = primitiveFloorAt(child as any, point, top);
      if (z == undefined) return;
      const params = (child as any).params;
      const hx = params.type == PrimitiveType.CYLINDER ? params.radius : params.width / 2;
      const hy = params.type == PrimitiveType.CYLINDER ? params.radius : params.length / 2;
      consider(z, [{ x: -hx, y: -hy }, { x: hx, y: -hy }, { x: hx, y: hy }, { x: -hx, y: hy }].map(toWorld));
      return;
    }
    if (child.type != ItemType.Contour) return;
    const cutout = child as CutoutLike;
    if (!cutout.points || cutout.points.length == 0) return;
    const back = -angle;
    const dx = point.x - t.x;
    const dy = point.y - t.y;
    const local = { x: dx * Math.cos(back) - dy * Math.sin(back), y: dx * Math.sin(back) + dy * Math.cos(back) };
    const { outer, holes } = pocketOutlinesOf(cutout);
    if (!pointInPolygon(local, outer) || holes.some((hole) => pointInPolygon(local, hole))) return;
    consider(t.z - cutout.height, outer.map(toWorld));
  });
  return best ? { item: (best as any).item, area: (best as any).area } : undefined;
};

// How far to move text so its middle is at the middle of the pocket under it.
export const centreInPocketShift = (
  organizer: Item & Gridfinity,
  text: TextLike,
  axes: "x" | "y" | "both"
): Point | undefined => {
  const middle = textCentreOf(text);
  const area = pocketUnder(organizer, middle);
  if (!area) return undefined;
  return {
    x: axes == "y" ? 0 : (area.minX + area.maxX) / 2 - middle.x,
    y: axes == "x" ? 0 : (area.minY + area.maxY) / 2 - middle.y,
  };
};
