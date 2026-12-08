import Point from "@/lib/data/Point";

export type Homography = number[];

export type LatticePoint = {
  i: number;
  j: number;
  point: Point;
};

export type GridRectangle = {
  i1: number;
  j1: number;
  i2: number;
  j2: number;
};

export type LatticeFit = {
  homography: Homography;
  inliers: LatticePoint[];
  rmsError: number;
  stepLength: number;
};

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

class SpatialIndex {
  private cells = new Map<string, number[]>();
  private points: Point[] = [];

  constructor(
    points: Point[],
    private cellSize: number
  ) {
    points.forEach((p) => this.add(p));
  }

  add(p: Point) {
    const index = this.points.length;
    this.points.push(p);
    const key = this.key(p.x, p.y);
    const cell = this.cells.get(key);
    if (cell) cell.push(index);
    else this.cells.set(key, [index]);
    return index;
  }

  private key(x: number, y: number) {
    return `${Math.floor(x / this.cellSize)},${Math.floor(y / this.cellSize)}`;
  }

  within(center: Point, radius: number): number[] {
    const result: number[] = [];
    const span = Math.ceil(radius / this.cellSize);
    const cx = Math.floor(center.x / this.cellSize);
    const cy = Math.floor(center.y / this.cellSize);
    for (let dx = -span; dx <= span; dx++) {
      for (let dy = -span; dy <= span; dy++) {
        const cell = this.cells.get(`${cx + dx},${cy + dy}`);
        if (!cell) continue;
        cell.forEach((index) => {
          if (distance(this.points[index], center) <= radius) {
            result.push(index);
          }
        });
      }
    }
    return result;
  }

  nearest(center: Point, radius: number): number | undefined {
    let best: number | undefined;
    let bestDistance = radius;
    this.within(center, radius).forEach((index) => {
      const d = distance(this.points[index], center);
      if (d <= bestDistance) {
        best = index;
        bestDistance = d;
      }
    });
    return best;
  }
}

export const dedupePoints = (points: Point[], radius: number): Point[] => {
  const kept = new SpatialIndex([], Math.max(radius, 1));
  const result: Point[] = [];
  points.forEach((p) => {
    if (kept.nearest(p, radius) == undefined) {
      kept.add(p);
      result.push(p);
    }
  });
  return result;
};

const median = (values: number[]) => {
  if (values.length == 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};

const neighbourDistances = (points: Point[], neighbours = 4): number[] => {
  const coarse = new SpatialIndex(points, 64);
  const result: number[] = [];
  points.forEach((p, index) => {
    let radius = 64;
    let found: number[] = [];
    while (found.length < neighbours && radius < 4096) {
      found = coarse
        .within(p, radius)
        .filter((other) => other != index)
        .map((other) => distance(p, points[other]))
        .sort((a, b) => a - b);
      radius *= 2;
    }
    result.push(...found.slice(0, neighbours));
  });
  return result;
};

// Grid spacing hypotheses: peaks of the neighbour-distance histogram on a
// log scale. Extra points (where guide lines or printed marks cross the
// grid) pull the plain median away from the real spacing, so several
// peaks are tried and the one that explains the most crossings wins.
export const stepCandidates = (points: Point[], count = 4): number[] => {
  const distances = neighbourDistances(points).filter((d) => d >= 3);
  if (distances.length == 0) return [];
  const binWidth = Math.log(1.06);
  const minLog = Math.log(3);
  const bins: number[] = [];
  distances.forEach((d) => {
    const bin = Math.floor((Math.log(d) - minLog) / binWidth);
    bins[bin] = (bins[bin] ?? 0) + 1;
  });
  const values = Array.from(bins, (v) => v ?? 0);
  const smoothed = values.map(
    (_, b) => (values[b - 1] ?? 0) + 2 * values[b] + (values[b + 1] ?? 0)
  );
  const peaks = smoothed
    .map((value, b) => ({ value, b }))
    .filter(
      ({ value, b }) =>
        value > 0 &&
        value >= (smoothed[b - 1] ?? 0) &&
        value > (smoothed[b + 1] ?? 0)
    )
    .sort((a, b) => b.value - a.value)
    .slice(0, count);
  return peaks.map(({ b }) => Math.exp(minLog + (b + 0.5) * binWidth));
};

// The two dominant directions of neighbour-to-neighbour vectors close to
// the given spacing (angles in radians, 0..π). Diagonal neighbours are
// √2 further away and fall outside the window.
export const basisAngles = (
  points: Point[],
  step: number
): [number, number] | undefined => {
  const index = new SpatialIndex(points, step);
  const bins = new Array(90).fill(0);
  points.forEach((p, n) => {
    index.within(p, step * 1.25).forEach((other) => {
      if (other == n) return;
      if (distance(p, points[other]) < step * 0.75) return;
      let angle = Math.atan2(points[other].y - p.y, points[other].x - p.x);
      if (angle < 0) angle += Math.PI;
      bins[Math.floor((angle / Math.PI) * 90) % 90]++;
    });
  });
  const smoothed = bins.map(
    (_, b) => bins[(b + 89) % 90] + 2 * bins[b] + bins[(b + 1) % 90]
  );
  const first = smoothed.indexOf(Math.max(...smoothed));
  if (smoothed[first] == 0) return undefined;
  let second = -1;
  smoothed.forEach((value, b) => {
    const separation = Math.min(Math.abs(b - first), 90 - Math.abs(b - first));
    if (separation >= 15 && (second < 0 || value > smoothed[second])) {
      second = b;
    }
  });
  if (second < 0 || smoothed[second] == 0) return undefined;
  const toAngle = (b: number) => ((b + 0.5) / 90) * Math.PI;
  return [toAngle(first), toAngle(second)];
};

export const estimateBasis = (
  points: Point[]
): { step: number; angles: [number, number] } | undefined => {
  if (points.length < 9) return undefined;
  for (const step of stepCandidates(points)) {
    const angles = basisAngles(points, step);
    if (angles) return { step, angles };
  }
  return undefined;
};

const DIRECTIONS: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

type Grown = {
  point: number;
  i: number;
  j: number;
  stepU: Point;
  stepV: Point;
};

// Breadth-first walk from the seed, predicting each neighbour from the
// local step (linear extrapolation), so steady perspective change is
// followed without assuming a global affine grid.
export const growLattice = (
  points: Point[],
  seed: number,
  step: number,
  angles: [number, number],
  tolerance = 0.25
): LatticePoint[] => {
  const index = new SpatialIndex(points, step / 2);
  const assigned = new Map<string, number>();
  const usedPoints = new Set<number>();
  const result: LatticePoint[] = [];
  const queue: Grown[] = [];

  const add = (entry: Grown) => {
    assigned.set(`${entry.i},${entry.j}`, entry.point);
    usedPoints.add(entry.point);
    result.push({ i: entry.i, j: entry.j, point: points[entry.point] });
    queue.push(entry);
  };

  add({
    point: seed,
    i: 0,
    j: 0,
    stepU: { x: Math.cos(angles[0]) * step, y: Math.sin(angles[0]) * step },
    stepV: { x: Math.cos(angles[1]) * step, y: Math.sin(angles[1]) * step },
  });

  while (queue.length > 0) {
    const current = queue.shift()!;
    const p = points[current.point];
    DIRECTIONS.forEach(([di, dj]) => {
      const ni = current.i + di;
      const nj = current.j + dj;
      if (assigned.has(`${ni},${nj}`)) return;
      const back = assigned.get(`${current.i - di},${current.j - dj}`);
      const axisStep = di != 0 ? current.stepU : current.stepV;
      const sign = di + dj;
      const predicted =
        back != undefined
          ? { x: 2 * p.x - points[back].x, y: 2 * p.y - points[back].y }
          : { x: p.x + sign * axisStep.x, y: p.y + sign * axisStep.y };
      const length = Math.max(1, distance(predicted, p));
      const found = index.nearest(predicted, tolerance * length);
      if (found == undefined || usedPoints.has(found)) return;
      const q = points[found];
      const measured = { x: (q.x - p.x) * sign, y: (q.y - p.y) * sign };
      add({
        point: found,
        i: ni,
        j: nj,
        stepU: di != 0 ? measured : current.stepU,
        stepV: dj != 0 ? measured : current.stepV,
      });
    });
  }
  return result;
};

const solveLinear = (matrix: number[][], vector: number[]): number[] | undefined => {
  const n = vector.length;
  const a = matrix.map((row, r) => [...row, vector[r]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(a[r][col]) > Math.abs(a[pivot][col])) pivot = r;
    }
    if (Math.abs(a[pivot][col]) < 1e-12) return undefined;
    [a[col], a[pivot]] = [a[pivot], a[col]];
    for (let r = 0; r < n; r++) {
      if (r == col) continue;
      const factor = a[r][col] / a[col][col];
      for (let c = col; c <= n; c++) a[r][c] -= factor * a[col][c];
    }
  }
  return a.map((row, r) => row[n] / row[r]);
};

export const applyHomography = (h: Homography, x: number, y: number): Point => {
  const w = h[6] * x + h[7] * y + h[8];
  return {
    x: (h[0] * x + h[1] * y + h[2]) / w,
    y: (h[3] * x + h[4] * y + h[5]) / w,
  };
};

type Normalization = { cx: number; cy: number; s: number };

const normalizationOf = (points: Point[]): Normalization => {
  const cx = points.reduce((acc, p) => acc + p.x, 0) / points.length;
  const cy = points.reduce((acc, p) => acc + p.y, 0) / points.length;
  const spread =
    points.reduce((acc, p) => acc + Math.hypot(p.x - cx, p.y - cy), 0) /
    points.length;
  return { cx, cy, s: spread > 0 ? Math.SQRT2 / spread : 1 };
};

// Least-squares direct linear transform with coordinate normalisation,
// mapping lattice coordinates (i, j) to image pixels.
export const fitHomography = (
  from: Point[],
  to: Point[]
): Homography | undefined => {
  if (from.length < 4) return undefined;
  const nf = normalizationOf(from);
  const nt = normalizationOf(to);
  const ata = Array.from({ length: 8 }, () => new Array(8).fill(0));
  const atb = new Array(8).fill(0);
  const accumulate = (row: number[], value: number) => {
    for (let r = 0; r < 8; r++) {
      atb[r] += row[r] * value;
      for (let c = 0; c < 8; c++) ata[r][c] += row[r] * row[c];
    }
  };
  from.forEach((f, k) => {
    const x = (f.x - nf.cx) * nf.s;
    const y = (f.y - nf.cy) * nf.s;
    const u = (to[k].x - nt.cx) * nt.s;
    const v = (to[k].y - nt.cy) * nt.s;
    accumulate([x, y, 1, 0, 0, 0, -u * x, -u * y], u);
    accumulate([0, 0, 0, x, y, 1, -v * x, -v * y], v);
  });
  const h = solveLinear(ata, atb);
  if (!h) return undefined;
  const hn = [...h, 1];
  // Undo normalisation: H = Tt⁻¹ · Hn · Tf
  const tf = [nf.s, 0, -nf.s * nf.cx, 0, nf.s, -nf.s * nf.cy, 0, 0, 1];
  const ttInv = [1 / nt.s, 0, nt.cx, 0, 1 / nt.s, nt.cy, 0, 0, 1];
  const multiply = (a: number[], b: number[]) => {
    const r = new Array(9).fill(0);
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 3; k++) r[i * 3 + j] += a[i * 3 + k] * b[k * 3 + j];
    return r;
  };
  const full = multiply(ttInv, multiply(hn, tf));
  return full.map((value) => value / full[8]);
};

const stepLengthOf = (h: Homography, i: number, j: number) => {
  const center = applyHomography(h, i, j);
  return (
    (distance(center, applyHomography(h, i + 1, j)) +
      distance(center, applyHomography(h, i, j + 1))) /
    2
  );
};

// Refits after dropping points far from the model, which removes
// mis-assigned crossings, printed marks and corners of the part itself.
// The cut-off is capped at a fraction of a square: when a whole region was
// linked with an offset, the spread of errors is large and a purely
// statistical cut-off would keep it.
export const robustLatticeFit = (lattice: LatticePoint[]): LatticeFit | undefined => {
  let current = lattice;
  let homography: Homography | undefined;
  for (let round = 0; round < 12; round++) {
    homography = fitHomography(
      current.map((it) => ({ x: it.i, y: it.j })),
      current.map((it) => it.point)
    );
    if (!homography) return undefined;
    const h = homography;
    const residuals = current.map((it) =>
      distance(applyHomography(h, it.i, it.j), it.point)
    );
    const mad = median(residuals) * 1.4826;
    const mid = current[Math.floor(current.length / 2)];
    const cap = 0.08 * stepLengthOf(h, mid.i, mid.j);
    const threshold = Math.max(0.75, Math.min(3 * mad, cap));
    const next = current.filter((_, k) => residuals[k] <= threshold);
    if (next.length == current.length || next.length < 8) break;
    current = next;
  }
  if (!homography) return undefined;
  const h = homography;
  const squared = current.map(
    (it) => distance(applyHomography(h, it.i, it.j), it.point) ** 2
  );
  const mid = current[Math.floor(current.length / 2)];
  const stepLength = stepLengthOf(h, mid.i, mid.j);
  return {
    homography: h,
    inliers: current,
    rmsError: Math.sqrt(squared.reduce((a, b) => a + b, 0) / squared.length),
    stepLength,
  };
};

// Largest lattice rectangle whose corners were detected and whose edges
// are mostly covered by detected crossings, so the rectangle lies on the
// grid itself (the interior may be hidden under the part).
export const largestCoveredRectangle = (
  inliers: LatticePoint[],
  minimumEdgeCoverage = 0.6
): GridRectangle | undefined => {
  if (inliers.length < 4) return undefined;
  const iMin = Math.min(...inliers.map((it) => it.i));
  const iMax = Math.max(...inliers.map((it) => it.i));
  const jMin = Math.min(...inliers.map((it) => it.j));
  const jMax = Math.max(...inliers.map((it) => it.j));
  const width = iMax - iMin + 1;
  const height = jMax - jMin + 1;
  const present = Array.from({ length: height }, () =>
    new Array(width).fill(0)
  );
  inliers.forEach((it) => (present[it.j - jMin][it.i - iMin] = 1));

  const rowPrefix = present.map((row) => {
    const prefix = [0];
    row.forEach((v) => prefix.push(prefix[prefix.length - 1] + v));
    return prefix;
  });
  const columnPrefix = Array.from({ length: width }, (_, c) => {
    const prefix = [0];
    for (let r = 0; r < height; r++) prefix.push(prefix[r] + present[r][c]);
    return prefix;
  });

  let best: GridRectangle | undefined;
  let bestArea = 0;
  for (let a = 0; a < width; a++) {
    for (let b = a + 2; b < width; b++) {
      for (let c = 0; c < height; c++) {
        if (!present[c][a] || !present[c][b]) continue;
        for (let d = c + 2; d < height; d++) {
          if (!present[d][a] || !present[d][b]) continue;
          const area = (b - a) * (d - c);
          if (area <= bestArea) continue;
          const horizontal = b - a + 1;
          const vertical = d - c + 1;
          const top = rowPrefix[c][b + 1] - rowPrefix[c][a];
          const bottom = rowPrefix[d][b + 1] - rowPrefix[d][a];
          const left = columnPrefix[a][d + 1] - columnPrefix[a][c];
          const right = columnPrefix[b][d + 1] - columnPrefix[b][c];
          if (
            top >= minimumEdgeCoverage * horizontal &&
            bottom >= minimumEdgeCoverage * horizontal &&
            left >= minimumEdgeCoverage * vertical &&
            right >= minimumEdgeCoverage * vertical
          ) {
            best = { i1: a + iMin, i2: b + iMin, j1: c + jMin, j2: d + jMin };
            bestArea = area;
          }
        }
      }
    }
  }
  return best;
};

// Gauss lattice reduction in image space: replaces a diagonal axis by the
// shorter true axis, so lattice rectangles are real grid rectangles.
export const reduceLattice = (fit: LatticeFit): LatticePoint[] => {
  const h = fit.homography;
  const ci = Math.round(
    fit.inliers.reduce((acc, it) => acc + it.i, 0) / fit.inliers.length
  );
  const cj = Math.round(
    fit.inliers.reduce((acc, it) => acc + it.j, 0) / fit.inliers.length
  );
  const origin = applyHomography(h, ci, cj);
  const vectorOf = (a: number, b: number) => {
    const p = applyHomography(h, ci + a, cj + b);
    return { x: p.x - origin.x, y: p.y - origin.y };
  };
  const dot = (p: Point, q: Point) => p.x * q.x + p.y * q.y;
  // Rows are the new axes written in old lattice coordinates.
  let u = [1, 0];
  let v = [0, 1];
  for (let iteration = 0; iteration < 20; iteration++) {
    const vu = vectorOf(u[0], u[1]);
    const vv = vectorOf(v[0], v[1]);
    if (dot(vv, vv) < dot(vu, vu)) {
      [u, v] = [v, u];
      continue;
    }
    const m = Math.round(dot(vu, vv) / dot(vu, vu));
    if (m == 0) break;
    v = [v[0] - m * u[0], v[1] - m * u[1]];
  }
  const determinant = u[0] * v[1] - u[1] * v[0];
  if (Math.abs(determinant) != 1) return fit.inliers;
  if (u[0] == 1 && u[1] == 0 && v[0] == 0 && v[1] == 1) return fit.inliers;
  // Old coordinates (i, j) = a·u + b·v, solved with the integer inverse.
  return fit.inliers.map((it) => ({
    i: Math.round((it.i * v[1] - it.j * v[0]) / determinant),
    j: Math.round((it.j * u[0] - it.i * u[1]) / determinant),
    point: it.point,
  }));
};

export type GridDetection = {
  corners: Point[];
  squaresAcross: number;
  squaresDown: number;
  inliers: Point[];
  rmsError: number;
  stepLength: number;
  rotation: number;
};

export type GridDetectionResult =
  | ({ found: true } & GridDetection)
  | { found: false; reason: string };

const MINIMUM_CROSSINGS = 16;
const MAXIMUM_RELATIVE_ERROR = 0.06;
const SEED_ATTEMPTS = 25;

export const detectGridFromPoints = (
  points: Point[],
  width: number,
  height: number
): GridDetectionResult => {
  if (points.length < MINIMUM_CROSSINGS) {
    return { found: false, reason: "No regular grid pattern was found." };
  }
  const center = { x: width / 2, y: height / 2 };
  const seeds = points
    .map((p, index) => ({ index, d: distance(p, center) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, SEED_ATTEMPTS);

  let best: LatticeFit | undefined;
  let largestLattice = 0;
  for (const step of stepCandidates(points)) {
    const angles = basisAngles(points, step);
    if (!angles) continue;
    let lattice: LatticePoint[] = [];
    for (const seed of seeds) {
      const grown = growLattice(points, seed.index, step, angles);
      if (grown.length > lattice.length) lattice = grown;
      if (lattice.length > points.length * 0.5) break;
    }
    largestLattice = Math.max(largestLattice, lattice.length);
    if (lattice.length < MINIMUM_CROSSINGS) continue;
    const fit = robustLatticeFit(lattice);
    if (fit && (!best || fit.inliers.length > best.inliers.length)) {
      best = fit;
    }
  }
  if (!best) {
    return {
      found: false,
      reason:
        largestLattice > 0
          ? `Only ${largestLattice} grid crossings could be linked together.`
          : "No regular grid pattern was found.",
    };
  }

  const reduced = reduceLattice(best);
  const fit = reduced == best.inliers ? best : robustLatticeFit(reduced);
  if (
    !fit ||
    fit.inliers.length < MINIMUM_CROSSINGS ||
    fit.rmsError > MAXIMUM_RELATIVE_ERROR * fit.stepLength
  ) {
    return {
      found: false,
      reason:
        "The grid crossings did not fit a flat grid. The mat may be curved or the lens distortion strong.",
    };
  }
  const rectangle = largestCoveredRectangle(fit.inliers);
  if (!rectangle) {
    return {
      found: false,
      reason: "No rectangle of at least 2 x 2 squares was fully visible.",
    };
  }

  const h = fit.homography;
  const midI = (rectangle.i1 + rectangle.i2) / 2;
  const midJ = (rectangle.j1 + rectangle.j2) / 2;
  const origin = applyHomography(h, midI, midJ);
  const alongI = applyHomography(h, midI + 1, midJ);
  const alongJ = applyHomography(h, midI, midJ + 1);
  const iIsAcross =
    Math.abs(alongI.x - origin.x) / Math.max(1e-9, distance(alongI, origin)) >=
    Math.abs(alongJ.x - origin.x) / Math.max(1e-9, distance(alongJ, origin));
  const acrossVector = iIsAcross
    ? { x: alongI.x - origin.x, y: alongI.y - origin.y }
    : { x: alongJ.x - origin.x, y: alongJ.y - origin.y };
  let rotation = (Math.atan2(acrossVector.y, acrossVector.x) * 180) / Math.PI;
  if (rotation > 90) rotation -= 180;
  if (rotation < -90) rotation += 180;

  const corners = [
    applyHomography(h, rectangle.i1, rectangle.j1),
    applyHomography(h, rectangle.i2, rectangle.j1),
    applyHomography(h, rectangle.i2, rectangle.j2),
    applyHomography(h, rectangle.i1, rectangle.j2),
  ];
  const spanI = rectangle.i2 - rectangle.i1;
  const spanJ = rectangle.j2 - rectangle.j1;
  return {
    found: true,
    corners,
    squaresAcross: iIsAcross ? spanI : spanJ,
    squaresDown: iIsAcross ? spanJ : spanI,
    inliers: fit.inliers.map((it) => it.point),
    rmsError: fit.rmsError,
    stepLength: fit.stepLength,
    rotation,
  };
};
