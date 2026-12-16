import Point from "@/lib/data/Point";
import { ContourOutline } from "./ContourPoints";
import { offsetPolygon, polygonArea, unionPolygons } from "@/lib/replicad/draw/PolygonOffset";

// "Choose outlines": an unticked outline that touches a ticked one (for
// example the space between pliers jaws, split off by a drawn line) is
// pocketed together with it instead of being dropped. Touching means the
// outlines come within `maxGap` (about a marker line's width) of each other.

const sampled = (points: Point[], max: number) => {
  if (points.length <= max) return points;
  const step = points.length / max;
  return Array.from({ length: max }, (_, i) => points[Math.floor(i * step)]);
};

const distanceToSegment = (p: Point, a: Point, b: Point) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length2 = dx * dx + dy * dy;
  const t = length2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / length2)) : 0;
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
};

// Smallest distance between two closed outlines (approximate: both are
// thinned to a few hundred points).
export const outlineDistance = (a: Point[], b: Point[]) => {
  const pa = sampled(a, 400);
  const pb = sampled(b, 400);
  let best = Infinity;
  for (const p of pb) {
    for (let i = 0; i < pa.length; i++) {
      const d = distanceToSegment(p, pa[i], pa[(i + 1) % pa.length]);
      if (d < best) best = d;
    }
  }
  return best;
};

// For every unticked outline, the ticked outline it gets merged into (or
// undefined: it is simply left out).
export const mergeTargetsOf = (
  outlines: ContourOutline[],
  selected: number[],
  maxGap: number
): (number | undefined)[] => {
  const isSelected = (i: number) => selected.length == 0 || selected.includes(i);
  return outlines.map((outline, i) => {
    if (isSelected(i)) return undefined;
    let target: number | undefined;
    let best = maxGap;
    outlines.forEach((other, j) => {
      if (j == i || !isSelected(j)) return;
      const d = outlineDistance(other.outline.points, outline.outline.points);
      if (d <= best) {
        best = d;
        target = j;
      }
    });
    return target;
  });
};

const counterClockwise = (points: Point[]) =>
  polygonArea(points) < 0 ? [...points].reverse() : points;

// One outline covering `base` and `extras` and the gap (up to `maxGap`)
// between them: grow all, unite, shrink back. Holes of all are kept.
export const mergedOutline = (
  base: ContourOutline,
  extras: ContourOutline[],
  maxGap: number
): ContourOutline => {
  if (extras.length == 0) return base;
  const reach = maxGap / 2 + 0.5;
  const grown = [base, ...extras].map((it) => counterClockwise(offsetPolygon(it.outline.points, reach)));
  const united = unionPolygons(grown);
  const outline = offsetPolygon(united, -reach);
  return {
    outline: { points: outline.length >= 3 ? outline : base.outline.points },
    holes: [...(base.holes ?? []), ...extras.flatMap((it) => it.holes ?? [])],
  };
};
