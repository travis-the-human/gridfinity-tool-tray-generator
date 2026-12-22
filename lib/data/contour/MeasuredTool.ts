import Point from "../Point";
import { ContourOutline } from "./ContourPoints";

// A tool given by its measured size: a rectangle with rounded corners, for
// tools that stand on edge in their pocket and are hard to trace.
export type MeasuredTool = {
  length: number;
  width: number;
  cornerRadius: number;
};

// Space around the outline on the imaginary sheet it is drawn on.
export const MEASURED_SHEET_MARGIN = 20;

export const measuredSheetOf = (tool: MeasuredTool) => ({
  width: tool.length + 2 * MEASURED_SHEET_MARGIN,
  height: tool.width + 2 * MEASURED_SHEET_MARGIN,
});

export const clampedRadius = (tool: MeasuredTool) =>
  Math.max(0, Math.min(tool.cornerRadius, tool.length / 2, tool.width / 2));

// The outline on its sheet (mm, Y down like a photo), centred.
export const measuredOutlineOf = (tool: MeasuredTool): ContourOutline => {
  const sheet = measuredSheetOf(tool);
  const cx = sheet.width / 2;
  const cy = sheet.height / 2;
  const hx = tool.length / 2;
  const hy = tool.width / 2;
  const r = clampedRadius(tool);
  const points: Point[] = [];
  const corners = [
    { x: hx - r, y: hy - r, start: 0 },
    { x: -hx + r, y: hy - r, start: 90 },
    { x: -hx + r, y: -hy + r, start: 180 },
    { x: hx - r, y: -hy + r, start: 270 },
  ];
  const steps = r > 0 ? Math.max(4, Math.ceil(r / 0.5)) : 0;
  corners.forEach((corner) => {
    if (steps == 0) {
      points.push({ x: cx + Math.sign(corner.x) * hx, y: cy + Math.sign(corner.y) * hy });
      return;
    }
    for (let i = 0; i <= steps; i++) {
      const a = ((corner.start + (90 * i) / steps) * Math.PI) / 180;
      points.push({ x: cx + corner.x + r * Math.cos(a), y: cy + corner.y + r * Math.sin(a) });
    }
  });
  return { outline: { points } };
};
