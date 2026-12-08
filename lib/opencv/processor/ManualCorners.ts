import * as cv from "@techstark/opencv-js";
import Point from "@/lib/data/Point";

// Corners are stored relative to the image (0..1) so they stay valid when
// the processing pipeline resizes the photo.
export const toImagePixels = (
  normalized: Point[],
  width: number,
  height: number
): Point[] => normalized.map((it) => ({ x: it.x * width, y: it.y * height }));

export const refineWindowFor = (width: number, height: number) =>
  Math.max(5, Math.round(Math.max(width, height) * 0.005));

type GrayImage = {
  data: ArrayLike<number>;
  width: number;
  height: number;
};

// Same least-squares formulation as OpenCV's cornerSubPix, which the
// opencv.js build does not export: the corner q is the point for which
// every image gradient g at p in the window is orthogonal to (p - q),
// i.e. sum(g gᵀ) q = sum(g gᵀ p).
export const refineCorner = (
  image: GrayImage,
  start: Point,
  halfWindow: number,
  iterations = 30
): Point => {
  const { data, width, height } = image;
  const sigma = halfWindow / 2;
  let q = { ...start };

  for (let iteration = 0; iteration < iterations; iteration++) {
    let a = 0;
    let b = 0;
    let c = 0;
    let bx = 0;
    let by = 0;
    const cx = Math.round(q.x);
    const cy = Math.round(q.y);
    for (let dy = -halfWindow; dy <= halfWindow; dy++) {
      const y = cy + dy;
      if (y < 1 || y >= height - 1) continue;
      for (let dx = -halfWindow; dx <= halfWindow; dx++) {
        const x = cx + dx;
        if (x < 1 || x >= width - 1) continue;
        const i = y * width + x;
        const gx = (data[i + 1] - data[i - 1]) / 2;
        const gy = (data[i + width] - data[i - width]) / 2;
        const rx = x - q.x;
        const ry = y - q.y;
        const weight = Math.exp(-(rx * rx + ry * ry) / (2 * sigma * sigma));
        const gxx = gx * gx * weight;
        const gxy = gx * gy * weight;
        const gyy = gy * gy * weight;
        a += gxx;
        b += gxy;
        c += gyy;
        bx += gxx * x + gxy * y;
        by += gxy * x + gyy * y;
      }
    }
    const determinant = a * c - b * b;
    if (Math.abs(determinant) < 1e-9) {
      return start;
    }
    const next = {
      x: (c * bx - b * by) / determinant,
      y: (a * by - b * bx) / determinant,
    };
    const step = Math.hypot(next.x - q.x, next.y - q.y);
    q = next;
    if (step < 0.01) break;
  }
  return q;
};

// The window follows the estimate on every iteration, so a click can be up
// to about two windows away. Anything that moves further is kept as
// clicked, since that means no corner was found nearby.
export const refineCornersIn = (
  image: GrayImage,
  corners: Point[]
): Point[] => {
  const halfWindow = refineWindowFor(image.width, image.height);
  return corners.map((corner) => {
    const refined = refineCorner(image, corner, halfWindow);
    const distance = Math.hypot(refined.x - corner.x, refined.y - corner.y);
    return Number.isFinite(distance) && distance <= 2 * halfWindow
      ? refined
      : corner;
  });
};

export const refineCorners = (gray: cv.Mat, corners: Point[]): Point[] =>
  refineCornersIn(
    { data: gray.data, width: gray.cols, height: gray.rows },
    corners
  );

// Puts the 4 reference corners in the order top-left, top-right,
// bottom-right, bottom-left, where the first edge is the one closest to
// horizontal. Works for any click order and for grids rotated up to 45°,
// unlike sorting by height alone.
export const orderReferenceCorners = (corners: Point[]): Point[] => {
  if (corners.length != 4) return corners;
  const cx = corners.reduce((acc, p) => acc + p.x, 0) / 4;
  const cy = corners.reduce((acc, p) => acc + p.y, 0) / 4;
  const clockwise = [...corners].sort(
    (a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx)
  );
  let start = 0;
  let bestScore = -Infinity;
  for (let k = 0; k < 4; k++) {
    const a = clockwise[k];
    const b = clockwise[(k + 1) % 4];
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    // Rightward and horizontal edge, preferring the upper one of the pair.
    const score = (b.x - a.x) / length - 1e-6 * (a.y + b.y);
    if (score > bestScore) {
      bestScore = score;
      start = k;
    }
  }
  return [0, 1, 2, 3].map((n) => clockwise[(start + n) % 4]);
};

export const isQuadrilateral = (corners?: Point[]): corners is Point[] =>
  !!corners && corners.length == 4;
