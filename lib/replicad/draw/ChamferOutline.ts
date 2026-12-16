import Point from "@/lib/data/Point";

// Outline helpers for the lead-in chamfer of a tool pocket.
//
// The chamfer is a ruled loft from the pocket outline up to a wider copy of
// it. A loft joins point i of one outline to point i of the other, so the
// wider copy is made by moving every point of the pocket outline straight
// out along its own normal. Where the outline folds back on itself (the gap
// between pliers jaws, a sharp inside corner) the move is limited to less
// than half the gap, so the wider copy never crosses itself and the chamfer
// simply gets smaller there.

const signedArea = (points: Point[]) => {
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return sum / 2;
};

// Counter-clockwise copy (outward normal of an edge is then (dy, -dx)).
export const counterClockwise = (points: Point[]) =>
  signedArea(points) < 0 ? [...points].reverse() : points;

const distanceToSegment = (p: Point, a: Point, b: Point) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length2 = dx * dx + dy * dy;
  const t = length2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / length2)) : 0;
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
};

// Douglas–Peucker on a closed outline: drops points that lie within
// `tolerance` of the line through their neighbours. Hand-traced outlines are
// sampled every fraction of a millimetre; most of those points add faces but
// no shape.
export const simplifyClosed = (points: Point[], tolerance: number): Point[] => {
  if (points.length <= 4) return points;
  // Split at the point farthest from the first one so both halves are open.
  let far = 0;
  let farDistance = -1;
  points.forEach((it, i) => {
    const d = Math.hypot(it.x - points[0].x, it.y - points[0].y);
    if (d > farDistance) {
      farDistance = d;
      far = i;
    }
  });
  const simplifyOpen = (open: Point[]): Point[] => {
    const keep = new Array(open.length).fill(false);
    keep[0] = keep[open.length - 1] = true;
    const stack: [number, number][] = [[0, open.length - 1]];
    while (stack.length) {
      const [start, end] = stack.pop()!;
      let index = -1;
      let max = tolerance;
      for (let i = start + 1; i < end; i++) {
        const d = distanceToSegment(open[i], open[start], open[end]);
        if (d > max) {
          max = d;
          index = i;
        }
      }
      if (index >= 0) {
        keep[index] = true;
        stack.push([start, index], [index, end]);
      }
    }
    return open.filter((_, i) => keep[i]);
  };
  const first = simplifyOpen(points.slice(0, far + 1));
  const second = simplifyOpen([...points.slice(far), points[0]]);
  const result = [...first, ...second.slice(1, -1)];
  return result.length >= 3 ? result : points;
};

// Adds points so that no edge is longer than `maxLength`; keeps the normals
// of long straight runs and gentle curves well defined.
export const densifyClosed = (points: Point[], maxLength: number): Point[] => {
  const result: Point[] = [];
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length];
    result.push(a);
    const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / maxLength);
    for (let s = 1; s < steps; s++) {
      result.push({ x: a.x + ((b.x - a.x) * s) / steps, y: a.y + ((b.y - a.y) * s) / steps });
    }
  });
  return result;
};

// Unit outward normal at each point of a counter-clockwise outline: the
// direction of the outline is taken over about `span` mm either side, so a
// wobbly hand-traced line does not make the chamfer wobble.
export const outwardNormals = (points: Point[], span: number): Point[] => {
  const n = points.length;
  const lengths = [0];
  for (let i = 1; i <= n; i++) {
    const a = points[i - 1];
    const b = points[i % n];
    lengths.push(lengths[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const total = lengths[n];
  const pointAt = (at: number): Point => {
    const target = ((at % total) + total) % total;
    let lo = 0;
    let hi = n;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (lengths[mid] <= target) lo = mid;
      else hi = mid;
    }
    const a = points[lo];
    const b = points[(lo + 1) % n];
    const segment = lengths[lo + 1] - lengths[lo] || 1;
    const t = (target - lengths[lo]) / segment;
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  };
  return points.map((_, i) => {
    // Never look further than a quarter of the way round.
    const reach = Math.min(span, total / 4);
    const before = pointAt(lengths[i] - reach);
    const after = pointAt(lengths[i] + reach);
    let tx = after.x - before.x;
    let ty = after.y - before.y;
    if (Math.hypot(tx, ty) < 1e-9) {
      const prev = points[(i - 1 + n) % n];
      const next = points[(i + 1) % n];
      tx = next.x - prev.x;
      ty = next.y - prev.y;
    }
    const length = Math.hypot(tx, ty) || 1;
    return { x: ty / length, y: -tx / length };
  });
};

// Distance from `origin` along `direction` to the first edge of the outline
// that is not next to point `index`; Infinity if the ray leaves the shape.
const rayDistance = (points: Point[], index: number, direction: Point) => {
  const n = points.length;
  const origin = points[index];
  let nearest = Infinity;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    if (i == index || j == index || i == (index - 1 + n) % n) continue;
    const a = points[i];
    const b = points[j];
    const ex = b.x - a.x;
    const ey = b.y - a.y;
    const denominator = direction.x * ey - direction.y * ex;
    if (Math.abs(denominator) < 1e-12) continue;
    const ax = a.x - origin.x;
    const ay = a.y - origin.y;
    const t = (ax * ey - ay * ex) / denominator;
    const u = (ax * direction.y - ay * direction.x) / denominator;
    if (t > 1e-6 && u >= 0 && u <= 1 && t < nearest) nearest = t;
  }
  return nearest;
};

const segmentsCross = (a: Point, b: Point, c: Point, d: Point) => {
  const cross = (p: Point, q: Point, r: Point) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  const d1 = cross(c, d, a);
  const d2 = cross(c, d, b);
  const d3 = cross(a, b, c);
  const d4 = cross(a, b, d);
  return d1 * d2 < 0 && d3 * d4 < 0;
};

// True if any two non-adjacent edges of the closed outline cross.
export const selfIntersects = (points: Point[]) => {
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const a = points[i];
    const b = points[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      if (i == 0 && j == n - 1) continue;
      if (segmentsCross(a, b, points[j], points[(j + 1) % n])) return true;
    }
  }
  return false;
};

// Spreads each limit to its neighbours within about 2 mm, so the widened
// outline does not kink where a limit starts.
const smoothLimits = (points: Point[], limits: number[], distance: number) => {
  const n = points.length;
  const smoothed = limits.slice();
  for (let i = 0; i < n; i++) {
    if (limits[i] >= distance) continue;
    for (const step of [1, -1]) {
      let travelled = 0;
      let k = i;
      while (travelled < 2) {
        const next = (k + step + n) % n;
        travelled += Math.hypot(points[next].x - points[k].x, points[next].y - points[k].y);
        k = next;
        if (k == i) break;
        const allowed = limits[i] + (distance - limits[i]) * (travelled / 2);
        if (allowed < smoothed[k]) smoothed[k] = allowed;
      }
    }
  }
  return smoothed;
};

const crossingPairs = (points: Point[]) => {
  const n = points.length;
  const pairs: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = points[i];
    const b = points[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      if (i == 0 && j == n - 1) continue;
      if (segmentsCross(a, b, points[j], points[(j + 1) % n])) pairs.push([i, j]);
    }
  }
  return pairs;
};

// Each point moved out along its normal by up to `distance`, but by less
// than half of the free space in front of it, so a narrow gap is never
// closed. Where the result still crosses itself (a V-shaped notch), the move
// is reduced around the crossing until it no longer does. Returns undefined
// if no clean outline is found.
export const widenedOutline = (
  points: Point[],
  normals: Point[],
  distance: number
): Point[] | undefined => {
  const n = points.length;
  // Where neighbouring normals converge (an inside bend), points moved
  // further than the meeting point would pass each other.
  const convergence = (i: number, j: number) => {
    const p = points[i];
    const q = points[j];
    const a = normals[i];
    const b = normals[j];
    const denominator = a.x * b.y - a.y * b.x;
    if (Math.abs(denominator) < 1e-9) return Infinity;
    const t = ((q.x - p.x) * b.y - (q.y - p.y) * b.x) / denominator;
    return t > 0 ? t : Infinity;
  };
  const limits = points.map((_, i) =>
    Math.min(
      distance,
      rayDistance(points, i, normals[i]) * 0.45,
      convergence(i, (i + 1) % n) * 0.8,
      convergence(i, (i - 1 + n) % n) * 0.8
    )
  );
  const moved = (amounts: number[]) =>
    points.map((it, i) => ({
      x: it.x + normals[i].x * amounts[i],
      y: it.y + normals[i].y * amounts[i],
    }));
  for (let attempt = 0; attempt < 16; attempt++) {
    const top = moved(smoothLimits(points, limits, distance));
    const pairs = crossingPairs(top);
    if (pairs.length == 0) return top;
    pairs.forEach(([i, j]) => {
      for (const center of [i, j]) {
        for (let k = -3; k <= 4; k++) {
          const index = (center + k + n) % n;
          limits[index] *= 0.5;
        }
      }
    });
  }
  return undefined;
};
