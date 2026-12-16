import Point from "@/lib/data/Point";

// Area of a polygon (shoelace).
export const areaOf = (points: Point[]) => {
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) / 2;
};

// The 4 points of a convex polygon (in order) spanning the largest area.
export const largestQuadOf = (hull: Point[]): Point[] | undefined => {
  const n = hull.length;
  if (n < 4) return undefined;
  let best: Point[] | undefined;
  let bestArea = 0;
  for (let a = 0; a < n - 3; a++)
    for (let b = a + 1; b < n - 2; b++)
      for (let c = b + 1; c < n - 1; c++)
        for (let d = c + 1; d < n; d++) {
          const quad = [hull[a], hull[b], hull[c], hull[d]];
          const area = areaOf(quad);
          if (area > bestArea) {
            bestArea = area;
            best = quad;
          }
        }
  return best;
};

