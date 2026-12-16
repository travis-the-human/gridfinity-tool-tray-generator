// Strokes drawn by hand on the traced outline (Traced Line step). Points are
// relative to the squared-up page (0-1 on both axes), widths are in mm.
// Strokes are applied to the ink mask in order: line and pencil strokes add
// ink, eraser strokes remove it, so ink can be erased and then redrawn.

export type InkPoint = { x: number; y: number };

export enum InkTool {
  LINE = "line",
  PENCIL = "pencil",
  ERASER = "eraser",
}

export type InkStroke = {
  // Missing on strokes saved by fork 2026.12.16 (two-point lines a → b).
  kind?: InkTool;
  points?: InkPoint[];
  // Line width, mm.
  width: number;
  // Fork 2026.12.16 format.
  a?: InkPoint;
  b?: InkPoint;
  erase?: boolean;
};

export const strokePointsOf = (stroke: InkStroke): InkPoint[] =>
  stroke.points ?? (stroke.a && stroke.b ? [stroke.a, stroke.b] : []);

export const isEraseStroke = (stroke: InkStroke) =>
  stroke.kind == InkTool.ERASER || (!stroke.kind && !!stroke.erase);

// Straight lines keep draggable end handles.
export const isLineStroke = (stroke: InkStroke) =>
  stroke.kind == InkTool.LINE || (!stroke.kind && !stroke.erase && !!stroke.a);

export const lineStrokeOf = (a: InkPoint, b: InkPoint, width: number): InkStroke => ({
  kind: InkTool.LINE,
  points: [a, b],
  width,
});

export const withEndpointMoved = (
  stroke: InkStroke,
  end: 0 | 1,
  point: InkPoint
): InkStroke => {
  const [a, b] = strokePointsOf(stroke);
  return lineStrokeOf(end == 0 ? point : a, end == 0 ? b : point, stroke.width);
};

const distanceToSegment = (p: InkPoint, a: InkPoint, b: InkPoint, aspect: number) => {
  // aspect = height / width, so distances are measured in page-width units.
  const ax = a.x, ay = a.y * aspect, bx = b.x, by = b.y * aspect;
  const px = p.x, py = p.y * aspect;
  const dx = bx - ax, dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared == 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSquared));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
};

// Douglas-Peucker; tolerance in page-width units.
export const simplifyPath = (points: InkPoint[], tolerance: number, aspect = 1): InkPoint[] => {
  if (points.length <= 2) return points;
  let maxDistance = 0;
  let index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const d = distanceToSegment(points[i], points[0], points[points.length - 1], aspect);
    if (d > maxDistance) {
      maxDistance = d;
      index = i;
    }
  }
  if (maxDistance <= tolerance) return [points[0], points[points.length - 1]];
  const left = simplifyPath(points.slice(0, index + 1), tolerance, aspect);
  const right = simplifyPath(points.slice(index), tolerance, aspect);
  return [...left.slice(0, -1), ...right];
};

// Index of the stroke drawn nearest to the point (within its half width plus
// a margin), latest first; undefined if none.
export const strokeAt = (
  strokes: InkStroke[],
  point: InkPoint,
  aspect: number,
  marginOf: (stroke: InkStroke) => number
): number | undefined => {
  for (let i = strokes.length - 1; i >= 0; i--) {
    const points = strokePointsOf(strokes[i]);
    const margin = marginOf(strokes[i]);
    for (let j = 0; j < points.length; j++) {
      const d =
        points.length == 1
          ? distanceToSegment(point, points[0], points[0], aspect)
          : j == 0
          ? Infinity
          : distanceToSegment(point, points[j - 1], points[j], aspect);
      if (d <= margin) return i;
    }
  }
  return undefined;
};
