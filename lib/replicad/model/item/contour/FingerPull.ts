import Point from "@/lib/data/Point";

// Geometry helpers for finger pulls: where a slot sits on an outline.

const signedArea = (points: Point[]) => {
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return sum / 2;
};

const cumulativeLengths = (points: Point[]) => {
  const lengths = [0];
  for (let i = 1; i <= points.length; i++) {
    const a = points[i - 1];
    const b = points[i % points.length];
    lengths.push(lengths[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  return lengths;
};

const pointAtLength = (points: Point[], lengths: number[], at: number): Point => {
  const total = lengths[lengths.length - 1];
  const target = ((at % total) + total) % total;
  let i = 1;
  while (i < lengths.length - 1 && lengths[i] < target) i++;
  const a = points[i - 1];
  const b = points[i % points.length];
  const span = lengths[i] - lengths[i - 1] || 1;
  const t = (target - lengths[i - 1]) / span;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
};

export type PullPlacement = {
  // Point on the outline.
  edge: Point;
  // Unit normal pointing out of the outline.
  normal: Point;
};

// Point and outward normal at `position` (0-1) of the way round the
// outline. The direction is averaged over `smoothing` mm either side, so
// hand-traced wobble does not tilt the slot.
export const pullPlacementOf = (
  points: Point[],
  position: number,
  smoothing = 3
): PullPlacement => {
  const lengths = cumulativeLengths(points);
  const total = lengths[lengths.length - 1];
  const at = position * total;
  const edge = pointAtLength(points, lengths, at);
  const before = pointAtLength(points, lengths, at - smoothing);
  const after = pointAtLength(points, lengths, at + smoothing);
  let tx = after.x - before.x;
  let ty = after.y - before.y;
  const length = Math.hypot(tx, ty) || 1;
  tx /= length;
  ty /= length;
  // Counter-clockwise outlines have their outside on the right.
  const ccw = signedArea(points) > 0;
  const normal = ccw ? { x: ty, y: -tx } : { x: -ty, y: tx };
  return { edge, normal };
};

// Position (0-1) of the outline point nearest to `point`, and its distance.
export const nearestPositionOn = (points: Point[], point: Point) => {
  const lengths = cumulativeLengths(points);
  const total = lengths[lengths.length - 1] || 1;
  let best = { position: 0, distance: Infinity };
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const span = dx * dx + dy * dy || 1;
    const t = Math.min(1, Math.max(0, ((point.x - a.x) * dx + (point.y - a.y) * dy) / span));
    const distance = Math.hypot(point.x - a.x - t * dx, point.y - a.y - t * dy);
    if (distance < best.distance) {
      best = { position: (lengths[i] + t * Math.sqrt(span)) / total, distance };
    }
  }
  return best;
};
