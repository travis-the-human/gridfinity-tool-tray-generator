import Point from "@/lib/data/Point";
import ContourPoints, { queryContourList } from "@/lib/data/contour/ContourPoints";
import { CutoutZones } from "@/lib/data/contour/ToolZones";

// Turns a traced outline so the tool lies along the X axis: the angle at
// which the outline's bounding rectangle is smallest (the rectangle's sides
// follow the tool), with the long side along X.

const cross = (o: Point, a: Point, b: Point) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

const convexHull = (input: Point[]): Point[] => {
  const points = [...input].sort((a, b) => (a.x == b.x ? a.y - b.y : a.x - b.x));
  if (points.length < 3) return points;
  const lower: Point[] = [];
  for (const p of points) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: Point[] = [];
  for (let i = points.length - 1; i >= 0; i--) {
    const p = points[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
};

const rotated = (p: Point, angle: number): Point => ({
  x: p.x * Math.cos(angle) - p.y * Math.sin(angle),
  y: p.x * Math.sin(angle) + p.y * Math.cos(angle),
});

const boxOf = (points: Point[]) => {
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
  return { minX, maxX, minY, maxY, width: maxX - minX, length: maxY - minY };
};

// Rotation (radians, -90°..90°) that turns the outline onto the X axis.
export const alignAngleOf = (points: Point[]): number => {
  const hull = convexHull(points);
  if (hull.length < 3) return 0;
  let best = 0;
  let bestArea = Infinity;
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i];
    const b = hull[(i + 1) % hull.length];
    const edge = Math.atan2(b.y - a.y, b.x - a.x);
    const box = boxOf(hull.map((it) => rotated(it, -edge)));
    const area = box.width * box.length;
    if (area < bestArea - 1e-9) {
      bestArea = area;
      best = box.width >= box.length ? -edge : -edge + Math.PI / 2;
    }
  }
  // Normalise to -90°..90°.
  while (best > Math.PI / 2) best -= Math.PI;
  while (best <= -Math.PI / 2) best += Math.PI;
  // Already straight within half a degree: leave it.
  return Math.abs(best) < (0.5 * Math.PI) / 180 ? 0 : best;
};

// The turn that aligns the largest contour, and the shift that centres the
// turned outline, as one point mapping (undefined when already straight).
// `angle` (radians) replaces the automatic one, e.g. the axis saved with the tool.
export const alignTransformOf = (
  contours: ContourPoints[],
  angleOverride?: number
): ((p: Point) => Point) | undefined => {
  if (contours.length == 0) return undefined;
  const outer = queryContourList(contours).findLargestContourOf().contour.points;
  let angle = angleOverride ?? alignAngleOf(outer);
  while (angle > Math.PI / 2) angle -= Math.PI;
  while (angle <= -Math.PI / 2) angle += Math.PI;
  if (angle == 0) return undefined;
  const box = boxOf(outer.map((it) => rotated(it, angle)));
  const cx = (box.minX + box.maxX) / 2;
  const cy = (box.minY + box.maxY) / 2;
  return (it: Point) => {
    const r = rotated(it, angle);
    return { x: r.x - cx, y: r.y - cy };
  };
};

// All contours turned by the angle that aligns the largest one, and centred
// on the middle of the turned outline.
export const alignedContoursOf = (contours: ContourPoints[]): ContourPoints[] => {
  const transform = alignTransformOf(contours);
  if (!transform) return contours;
  return contours.map((contour) => ({ ...contour, points: contour.points.map(transform) }));
};

// The same for a tool cutout, moving its depth zone split lines with it.
export const alignedCutoutOf = <T extends { points: ContourPoints[]; zones?: CutoutZones }>(
  item: T,
  angleOverride?: number
): T => {
  const transform = alignTransformOf(item.points, angleOverride);
  if (!transform) return item;
  return {
    ...item,
    points: item.points.map((contour) => ({ ...contour, points: contour.points.map(transform) })),
    zones: item.zones
      ? {
          ...item.zones,
          lines: item.zones.lines.map((it) => ({ a: transform(it.a), b: transform(it.b) })),
          axis: item.zones.axis
            ? { from: transform(item.zones.axis.from), to: transform(item.zones.axis.to) }
            : undefined,
        }
      : undefined,
  };
};

export const alignedPointsOf = (points: Point[]): Point[] => {
  const angle = alignAngleOf(points);
  return angle == 0 ? points : points.map((it) => rotated(it, angle));
};
