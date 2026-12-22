import Point from "../Point";

// Pocket depth zones of a tool, saved with the tool. The tool's long axis is
// at `angle` (degrees, in the tool's own outline coordinates); each split is
// a straight cut across the whole outline, at right angles to the axis, at a
// position measured along the axis (`splits`, mm, ascending). `depths` has
// one pocket depth per zone (splits + 1), in order along the axis.
export type ToolZones = {
  angle: number;
  splits: number[];
  depths: number[];
  // Show positions from the other end (display only).
  flipped?: boolean;
};

// The same zones in a tool cutout's own frame: each split as a line through
// two points, in order along the axis.
export type CutoutZones = {
  lines: { a: Point; b: Point }[];
  depths: number[];
  // Two points along the axis, `to` further along: sets which way the
  // depths run (the outline may have been mirrored on the way here).
  axis?: { from: Point; to: Point };
};

export type Slice = { s: number; width: number; center: number };

const rad = (deg: number) => (deg * Math.PI) / 180;

export const along = (p: Point, angle: number) => {
  const a = rad(angle);
  return p.x * Math.cos(a) + p.y * Math.sin(a);
};

export const across = (p: Point, angle: number) => {
  const a = rad(angle);
  return -p.x * Math.sin(a) + p.y * Math.cos(a);
};

export const rangeAlong = (rings: Point[][], angle: number) => {
  let min = Infinity;
  let max = -Infinity;
  rings.forEach((ring) =>
    ring.forEach((p) => {
      const s = along(p, angle);
      min = Math.min(min, s);
      max = Math.max(max, s);
    })
  );
  return { min, max, length: max - min };
};

// Cross-sections of the outline at right angles to the axis, `count` of
// them: the width inside the outline and the middle of that width.
export const widthProfile = (rings: Point[][], angle: number, count = 160): Slice[] => {
  const { min, length } = rangeAlong(rings, angle);
  if (!isFinite(length) || length <= 0) return [];
  const projected = rings.map((ring) => ring.map((p) => ({ s: along(p, angle), t: across(p, angle) })));
  const slices: Slice[] = [];
  for (let i = 0; i < count; i++) {
    const s = min + ((i + 0.5) / count) * length;
    const ts: number[] = [];
    projected.forEach((ring) => {
      for (let j = 0; j < ring.length; j++) {
        const p = ring[j];
        const q = ring[(j + 1) % ring.length];
        if (p.s <= s == q.s <= s) continue;
        ts.push(p.t + ((s - p.s) / (q.s - p.s)) * (q.t - p.t));
      }
    });
    ts.sort((a, b) => a - b);
    let width = 0;
    let moment = 0;
    for (let k = 0; k + 1 < ts.length; k += 2) {
      const w = ts[k + 1] - ts[k];
      width += w;
      moment += w * (ts[k] + ts[k + 1]) * 0.5;
    }
    slices.push({ s, width, center: width > 0 ? moment / width : 0 });
  }
  return slices;
};

const percentile = (values: number[], p: number) => {
  const sorted = values.filter((it) => it > 0).sort((a, b) => a - b);
  if (sorted.length == 0) return 0;
  return sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];
};

const normalised = (angle: number) => ((angle % 180) + 180) % 180;

// The tool's long axis. The smallest enclosing rectangle tilts on lopsided
// tools (a claw hammer's claw pulls it ~16° off), so instead: the angle at
// which the typical cross-section is narrowest for the length, refined by a
// straight line through the middles of the thin part's cross-sections.
export const toolAxisOf = (rings: Point[][]): number => {
  if (rings.every((ring) => ring.length < 3)) return 0;
  let best = { score: Infinity, angle: 0 };
  for (let angle = 0; angle < 180; angle += 1) {
    const slices = widthProfile(rings, angle, 90);
    const length = rangeAlong(rings, angle).length;
    const score = percentile(slices.map((it) => it.width), 40) / length;
    if (score < best.score) best = { score, angle };
  }
  let angle = best.angle;
  for (let round = 0; round < 3; round++) {
    const slices = widthProfile(rings, angle, 200);
    const limit = 1.25 * percentile(slices.map((it) => it.width), 40);
    const thin = slices.filter((it) => it.width > 0 && it.width <= limit);
    if (thin.length < 5) break;
    const n = thin.length;
    const meanS = thin.reduce((sum, it) => sum + it.s, 0) / n;
    const meanC = thin.reduce((sum, it) => sum + it.center, 0) / n;
    const sxx = thin.reduce((sum, it) => sum + (it.s - meanS) ** 2, 0);
    const sxy = thin.reduce((sum, it) => sum + (it.s - meanS) * (it.center - meanC), 0);
    if (sxx == 0) break;
    angle += (Math.atan(sxy / sxx) * 180) / Math.PI;
  }
  const rounded = Math.round(normalised(angle) * 10) / 10;
  return rounded >= 180 ? 0 : rounded;
};

// Where the outline's width changes most sharply (handle to shaft), as a
// position along the axis; undefined when the width hardly changes.
export const suggestedSplitOf = (rings: Point[][], angle: number): number | undefined => {
  const slices = widthProfile(rings, angle, 120);
  if (slices.length < 10) return undefined;
  const smooth = slices.map((it, i) => {
    const near = slices.slice(Math.max(0, i - 1), i + 2);
    return near.reduce((sum, n) => sum + n.width, 0) / near.length;
  });
  const maxWidth = Math.max(...smooth);
  const margin = Math.ceil(slices.length * 0.08);
  let best = { jump: 0, index: -1 };
  for (let i = margin; i < slices.length - margin - 3; i++) {
    const jump = Math.abs(smooth[i + 3] - smooth[i]);
    if (jump > best.jump) best = { jump, index: i + 1 };
  }
  if (best.index < 0 || best.jump < 0.3 * maxWidth) return undefined;
  // The middle of the steepest stretch.
  return (slices[best.index].s + slices[best.index + 1].s) / 2;
};

export const zoneCountOf = (zones?: ToolZones) => (zones ? zones.splits.length + 1 : 1);

export const deepestOf = (zones: ToolZones | CutoutZones | undefined, fallback: number) =>
  zones && zones.depths.length > 0 ? Math.max(...zones.depths) : fallback;

// Two points on each split line, in tool coordinates, for carrying the splits
// through the same transformations as the outline.
export const splitLinePoints = (zones: ToolZones): { a: Point; b: Point }[] => {
  const a = rad(zones.angle);
  const u = { x: Math.cos(a), y: Math.sin(a) };
  const v = { x: -Math.sin(a), y: Math.cos(a) };
  return zones.splits.map((s) => ({
    a: { x: u.x * s - v.x * 50, y: u.y * s - v.y * 50 },
    b: { x: u.x * s + v.x * 50, y: u.y * s + v.y * 50 },
  }));
};

export const axisPoints = (zones: ToolZones) => {
  const a = rad(zones.angle);
  return { from: { x: 0, y: 0 }, to: { x: Math.cos(a) * 100, y: Math.sin(a) * 100 } };
};

// Along-axis frame of a cutout's split lines: the unit axis direction and
// each line's position on it. The axis is oriented so positions increase.
export const cutoutZoneFrame = (zones: CutoutZones) => {
  if (zones.lines.length == 0) return undefined;
  const { a, b } = zones.lines[0];
  let u: Point;
  if (zones.axis) {
    const { from, to } = zones.axis;
    const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    u = { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
  } else {
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    u = { x: -(b.y - a.y) / length, y: (b.x - a.x) / length };
  }
  const positionOf = (line: { a: Point; b: Point }) =>
    ((line.a.x + line.b.x) / 2) * u.x + ((line.a.y + line.b.y) / 2) * u.y;
  let positions = zones.lines.map(positionOf);
  if (!zones.axis && positions.length > 1 && positions[positions.length - 1] < positions[0]) {
    u = { x: -u.x, y: -u.y };
    positions = positions.map((it) => -it);
  }
  return { u, positions };
};

// Which zone a point of a cutout lies in (0 = before the first split).
export const zoneIndexAt = (zones: CutoutZones, point: Point) => {
  const frame = cutoutZoneFrame(zones);
  if (!frame) return 0;
  const s = point.x * frame.u.x + point.y * frame.u.y;
  return frame.positions.filter((it) => it < s).length;
};
