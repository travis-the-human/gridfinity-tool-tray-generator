import Point from "@/lib/data/Point";
import { offsetPolygon } from "@/lib/replicad/draw/PolygonOffset";
import Item from "../../Item";
import ItemType from "../../ItemType";
import PrimitiveType from "../PrimitiveType";
import { Bounds, insideBoundsOf, pocketOutlineOf } from "../contour/CutoutPlacement";
import { defaultCutoutParams, fingerHoleSettingsOf } from "../contour/CutoutParams";
import { pointInPolygon, textFootprintOf } from "../TextSurface";
import Gridfinity, { organizerTopOf } from "./Gridfinity";
import { placedTextsOf } from "../PlacedText";
import { placedChildrenOf, toOrganizerFrame, worldChildrenOf } from "../GroupFrames";

// "Create bonus pocket": the largest X/Y-aligned rectangular pocket that fits in an
// organizer's free space, the wall thickness away from its walls and from
// every cutout, shape and text.

const STEP = 0.5;
export const POCKET_CORNER_RADIUS = 2;
export const MIN_POCKET_SIZE = 10;

// Texts inside groups (on the group, or in a pocket in it), in the organizer's frame.
const textsInGroupsOf = (organizer: Item & Gridfinity, skip?: string): Item[] =>
  placedChildrenOf(organizer)
    .filter((it) => it.group && it.item.id != skip)
    .flatMap(({ world }) => {
      if (world.type == ItemType.Text) return [world];
      const inside = ((world as any).items ?? []) as Item[];
      return inside.filter((it) => it.type == ItemType.Text).map((it) => toOrganizerFrame(it, world as any));
    });

// A tool pocket's finger pockets: round holes cut from the top, positions in
// the tool pocket's own frame, turned and moved with it into the organizer's.
const fingerHoleCirclesOf = (contour: Item): Point[][] => {
  const cutout = (contour as any).cutout;
  if (!cutout) return [];
  const { positions, diameter } = fingerHoleSettingsOf(cutout);
  if (diameter <= 0) return [];
  const angle = ((contour.rotation?.z ?? 0) * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const t = contour.translation ?? { x: 0, y: 0, z: 0 };
  const radius = diameter / 2;
  return positions.map((c: Point) => {
    const x = c.x * cos - c.y * sin + t.x;
    const y = c.x * sin + c.y * cos + t.y;
    return Array.from({ length: 32 }, (_, i) => {
      const a = (i / 32) * 2 * Math.PI;
      // Slightly outside the true circle so the polygon never cuts inside it.
      const r = radius / Math.cos(Math.PI / 32);
      return { x: x + r * Math.cos(a), y: y + r * Math.sin(a) };
    });
  });
};

// Each item's footprint at the organizer's top, in the organizer's frame.
// `skip` leaves one pocket (and any text in it) out: the one being refitted.
const footprintsOf = (organizer: Item & Gridfinity, skip?: string): Point[][] => [
  ...textsInGroupsOf(organizer, skip).map((world) => textFootprintOf(world as any)),
  ...placedTextsOf(organizer)
    .filter(({ cutout }) => cutout?.id != skip || !skip)
    .map(({ world }) => textFootprintOf(world as any)),
  ...worldChildrenOf(organizer).filter((child) => child.id != skip).flatMap((child): Point[][] => {
    if (child.type == ItemType.Contour) {
      const outline = pocketOutlineOf(child as any);
      return [...(outline.length >= 3 ? [outline] : []), ...fingerHoleCirclesOf(child)];
    }
    if (child.type == ItemType.Primitive) {
      const params = (child as any).params;
      const t = child.translation ?? { x: 0, y: 0, z: 0 };
      const angle = ((child.rotation?.z ?? 0) * Math.PI) / 180;
      const turn = (p: Point) => ({
        x: p.x * Math.cos(angle) - p.y * Math.sin(angle) + t.x,
        y: p.x * Math.sin(angle) + p.y * Math.cos(angle) + t.y,
      });
      if (params.type == PrimitiveType.BOX) {
        const w = params.width / 2 + (params.chamfer ?? 0);
        const l = params.length / 2 + (params.chamfer ?? 0);
        return [[{ x: -w, y: -l }, { x: w, y: -l }, { x: w, y: l }, { x: -w, y: l }].map(turn)];
      }
      const radius = params.radius ?? 0;
      if (radius <= 0) return [];
      const reach = params.type == PrimitiveType.CAPSULE ? radius + (params.middleHeight ?? 0) / 2 : radius;
      return [
        Array.from({ length: 24 }, (_, i) => {
          const a = (i / 24) * 2 * Math.PI;
          return turn({ x: reach * Math.cos(a), y: reach * Math.sin(a) });
        }),
      ];
    }
    return [];
  }),
];

const segmentsCross = (a: Point, b: Point, c: Point, d: Point) => {
  const cross = (o: Point, p: Point, q: Point) => (p.x - o.x) * (q.y - o.y) - (p.y - o.y) * (q.x - o.x);
  const d1 = cross(c, d, a);
  const d2 = cross(c, d, b);
  const d3 = cross(a, b, c);
  const d4 = cross(a, b, d);
  return d1 * d2 < 0 && d3 * d4 < 0;
};

type Obstacle = { polygon: Point[]; bounds: Bounds };

const boundsOf = (points: Point[]): Bounds => ({
  minX: Math.min(...points.map((p) => p.x)),
  maxX: Math.max(...points.map((p) => p.x)),
  minY: Math.min(...points.map((p) => p.y)),
  maxY: Math.max(...points.map((p) => p.y)),
});

export const rectHitsPolygon = (rect: Bounds, obstacle: Obstacle): boolean => {
  const { bounds, polygon } = obstacle;
  if (bounds.maxX <= rect.minX || bounds.minX >= rect.maxX || bounds.maxY <= rect.minY || bounds.minY >= rect.maxY) {
    return false;
  }
  if (polygon.some((p) => p.x > rect.minX && p.x < rect.maxX && p.y > rect.minY && p.y < rect.maxY)) return true;
  const corners = [
    { x: rect.minX, y: rect.minY },
    { x: rect.maxX, y: rect.minY },
    { x: rect.maxX, y: rect.maxY },
    { x: rect.minX, y: rect.maxY },
  ];
  if (corners.some((c) => pointInPolygon(c, polygon))) return true;
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    for (let j = 0; j < 4; j++) if (segmentsCross(a, b, corners[j], corners[(j + 1) % 4])) return true;
  }
  return false;
};

// Largest rectangle of free cells (histogram method), in cell indices.
const largestFreeRect = (free: boolean[][], nx: number, ny: number) => {
  const heights = new Array(nx).fill(0);
  let best = { area: 0, x0: 0, x1: 0, y0: 0, y1: 0 };
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) heights[i] = free[j][i] ? heights[i] + 1 : 0;
    const stack: number[] = [];
    for (let i = 0; i <= nx; i++) {
      const h = i == nx ? 0 : heights[i];
      while (stack.length > 0 && heights[stack[stack.length - 1]] >= h) {
        const top = stack.pop()!;
        const left = stack.length > 0 ? stack[stack.length - 1] + 1 : 0;
        const area = heights[top] * (i - left);
        if (area > best.area) best = { area, x0: left, x1: i, y0: j - heights[top] + 1, y1: j + 1 };
      }
      stack.push(i);
    }
  }
  return best;
};

export type PocketPlan = {
  // The pocket's outline at the top, chamfer included.
  top: Bounds;
  width: number;
  length: number;
  depth: number;
  chamfer: number;
  center: Point;
};

export const planPocket = (
  organizer: Item & Gridfinity,
  options: { skip?: string; chamfer?: number } = {}
): PocketPlan | undefined => {
  const params = organizer.params;
  const wall = Math.max(0, params.wallThickness ?? 0);
  const chamfer = options.chamfer ?? defaultCutoutParams().chamfer;
  const inside = insideBoundsOf(params);
  const obstacles: Obstacle[] = footprintsOf(organizer, options.skip)
    .map((points) => (wall > 0 ? offsetPolygon(points, wall) : points))
    .filter((it) => it.length >= 3)
    .map((polygon) => ({ polygon, bounds: boundsOf(polygon) }));
  const fits = (rect: Bounds) =>
    rect.minX >= inside.minX - 1e-9 &&
    rect.maxX <= inside.maxX + 1e-9 &&
    rect.minY >= inside.minY - 1e-9 &&
    rect.maxY <= inside.maxY + 1e-9 &&
    obstacles.every((it) => !rectHitsPolygon(rect, it));

  const nx = Math.floor((inside.maxX - inside.minX) / STEP);
  const ny = Math.floor((inside.maxY - inside.minY) / STEP);
  if (nx <= 0 || ny <= 0) return undefined;
  const cell = (i: number, j: number): Bounds => ({
    minX: inside.minX + i * STEP,
    maxX: inside.minX + (i + 1) * STEP,
    minY: inside.minY + j * STEP,
    maxY: inside.minY + (j + 1) * STEP,
  });
  const free = Array.from({ length: ny }, (_, j) => Array.from({ length: nx }, (_, i) => fits(cell(i, j))));
  const best = largestFreeRect(free, nx, ny);
  if (best.area <= 0) return undefined;
  const rect: Bounds = {
    minX: inside.minX + best.x0 * STEP,
    maxX: inside.minX + best.x1 * STEP,
    minY: inside.minY + best.y0 * STEP,
    maxY: inside.minY + best.y1 * STEP,
  };
  // Grow each side up to the exact obstacle edges.
  const grow = (side: keyof Bounds, sign: number) => {
    for (let k = 0; k < STEP / 0.02; k++) {
      const next = { ...rect, [side]: rect[side] + sign * 0.02 };
      if (!fits(next)) break;
      rect[side] = next[side];
    }
  };
  grow("minX", -1);
  grow("maxX", 1);
  grow("minY", -1);
  grow("maxY", 1);
  const width = rect.maxX - rect.minX - 2 * chamfer;
  const length = rect.maxY - rect.minY - 2 * chamfer;
  if (width < MIN_POCKET_SIZE || length < MIN_POCKET_SIZE) return undefined;
  return {
    top: rect,
    width: Math.floor(width * 10) / 10,
    length: Math.floor(length * 10) / 10,
    depth: Math.max(0, organizerTopOf(organizer) - wall),
    chamfer,
    center: { x: (rect.minX + rect.maxX) / 2, y: (rect.minY + rect.maxY) / 2 },
  };
};
