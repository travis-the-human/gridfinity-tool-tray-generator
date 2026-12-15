import Point from "@/lib/data/Point";

// Orders 4 corners as top-left, top-right, bottom-right, bottom-left, taking
// the most horizontal edge as the top, so a reference rotated in the photo
// is not mirrored or turned.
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


export type OrientedSize = {
  width: number;
  height: number;
  landscape: boolean;
  swapped: boolean;
};

const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);

// Width and height for a reference rectangle so that its long side lies
// along the long side of the 4 picked corners. Corners are normalized
// (0-1) image coordinates. Only swaps when the picked shape clearly
// disagrees (more than 10 %), so a square-ish reference is left alone.
export const orientedReferenceSize = (
  corners: Point[],
  imageSize: { width: number; height: number },
  width: number,
  height: number
): OrientedSize => {
  if (corners.length != 4 || width <= 0 || height <= 0) {
    return { width, height, landscape: width > height, swapped: false };
  }
  const pixels = corners.map((it) => ({
    x: it.x * imageSize.width,
    y: it.y * imageSize.height,
  }));
  const [tl, tr, br, bl] = orderReferenceCorners(pixels);
  const across = (distance(tl, tr) + distance(bl, br)) / 2;
  const down = (distance(tl, bl) + distance(tr, br)) / 2;
  const picked = Math.log(across / down);
  const given = Math.log(width / height);
  const swap = Math.abs(picked) > 0.1 && Math.sign(picked) != Math.sign(given);
  const result = swap ? { width: height, height: width } : { width, height };
  return { ...result, landscape: result.width > result.height, swapped: swap };
};
