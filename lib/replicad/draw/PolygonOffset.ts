import Point from "@/lib/data/Point";
// @ts-ignore: clipper-lib has no bundled types.
import ClipperLib from "clipper-lib";

// Polygon offsetting with Clipper (integer coordinates, scaled). Far
// faster than OpenCascade's 2D offset on hand-traced outlines, which have
// hundreds of short segments.
const SCALE = 1000;
// Largest distance between a rounded corner and its true arc, in mm.
const ARC_TOLERANCE = 0.02;

const toPath = (points: Point[]) =>
  points.map((it) => ({ X: Math.round(it.x * SCALE), Y: Math.round(it.y * SCALE) }));

const fromPath = (path: { X: number; Y: number }[]): Point[] =>
  path.map((it) => ({ x: it.X / SCALE, y: it.Y / SCALE }));

export const polygonArea = (points: Point[]) => {
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return sum / 2;
};

// All outlines of `points` grown (+) or shrunk (−) by `distance`, with
// round corners. Growing can close a narrow notch into a hole and
// shrinking can split a shape, so several outlines may come back.
export const offsetPolygonAll = (points: Point[], distance: number): Point[][] => {
  if (distance == 0) return [points];
  const offset = new ClipperLib.ClipperOffset(2, ARC_TOLERANCE * SCALE);
  offset.AddPath(toPath(points), ClipperLib.JoinType.jtRound, ClipperLib.EndType.etClosedPolygon);
  const solution: { X: number; Y: number }[][] = [];
  offset.Execute(solution, distance * SCALE);
  return solution.map(fromPath);
};

// The largest outline after offsetting (holes and slivers dropped), in the
// same winding as the input.
export const offsetPolygon = (points: Point[], distance: number): Point[] => {
  const all = offsetPolygonAll(points, distance);
  if (all.length == 0) return [];
  let best = all[0];
  all.forEach((it) => {
    if (Math.abs(polygonArea(it)) > Math.abs(polygonArea(best))) best = it;
  });
  const sameWinding = Math.sign(polygonArea(best)) == Math.sign(polygonArea(points));
  return sameWinding ? best : [...best].reverse();
};

// `count` points evenly spaced along a closed outline.
export const resampleClosed = (points: Point[], count: number): Point[] => {
  const lengths = [0];
  for (let i = 1; i <= points.length; i++) {
    const a = points[i - 1];
    const b = points[i % points.length];
    lengths.push(lengths[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const total = lengths[lengths.length - 1];
  const result: Point[] = [];
  let segment = 1;
  for (let k = 0; k < count; k++) {
    const target = (k / count) * total;
    while (segment < lengths.length - 1 && lengths[segment] < target) segment++;
    const a = points[segment - 1];
    const b = points[segment % points.length];
    const span = lengths[segment] - lengths[segment - 1] || 1;
    const t = (target - lengths[segment - 1]) / span;
    result.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  }
  return result;
};

// Rotates a closed outline to start at its point nearest to `start`.
export const startingNear = (points: Point[], start: Point): Point[] => {
  let best = 0;
  let bestDistance = Infinity;
  points.forEach((it, index) => {
    const distance = Math.hypot(it.x - start.x, it.y - start.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = index;
    }
  });
  return [...points.slice(best), ...points.slice(0, best)];
};

export const perimeterOf = (points: Point[]) => {
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    sum += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return sum;
};

// Union of closed outlines; returns the largest result (with the winding
// of the first input).
export const unionPolygons = (polygons: Point[][]): Point[] => {
  const clipper = new ClipperLib.Clipper();
  polygons.forEach((it) => clipper.AddPath(toPath(it), ClipperLib.PolyType.ptSubject, true));
  const solution: { X: number; Y: number }[][] = [];
  clipper.Execute(
    ClipperLib.ClipType.ctUnion,
    solution,
    ClipperLib.PolyFillType.pftNonZero,
    ClipperLib.PolyFillType.pftNonZero
  );
  if (solution.length == 0) return polygons[0];
  let best = fromPath(solution[0]);
  solution.slice(1).forEach((it) => {
    const candidate = fromPath(it);
    if (Math.abs(polygonArea(candidate)) > Math.abs(polygonArea(best))) best = candidate;
  });
  const sameWinding = Math.sign(polygonArea(best)) == Math.sign(polygonArea(polygons[0]));
  return sameWinding ? best : [...best].reverse();
};

// A rounded slot (stadium) of `length` × `width` centred at `center`,
// its long axis along the unit vector `axis`.
export const slotPolygon = (
  center: Point,
  axis: Point,
  length: number,
  width: number,
  segments = 16
): Point[] => {
  const r = width / 2;
  const half = Math.max(0, length / 2 - r);
  const normal = { x: -axis.y, y: axis.x };
  const points: Point[] = [];
  const angle0 = Math.atan2(axis.y, axis.x);
  for (const [end, sign] of [[half, 1], [-half, -1]] as const) {
    const cx = center.x + axis.x * end;
    const cy = center.y + axis.y * end;
    for (let i = 0; i <= segments; i++) {
      const a = angle0 + (sign > 0 ? -Math.PI / 2 : Math.PI / 2) + (Math.PI * i) / segments;
      points.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
    }
  }
  void normal;
  return points;
};
