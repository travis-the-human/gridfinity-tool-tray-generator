import * as cv from "@techstark/opencv-js";
import { ContourOutline, pointsFrom } from "@/lib/data/contour/ContourPoints";

export enum MarkerType {
  // Use the most common bold colour on the page, or dark ink if there is none.
  AUTO = "auto",
  COLOR = "color",
  DARK = "dark",
}

// A line drawn by hand on the calibration image: adds ink (closing a gap
// or splitting an area) or erases it. Ends are fractions (0-1) of the page.
export type { InkStroke } from "./InkStroke";
import type { InkStroke } from "./InkStroke";

export type TraceInkSettings = {
  // Lines drawn on the image (see InkStroke).
  strokes?: InkStroke[];
  markerType: MarkerType;
  // Marker colour as #rrggbb, used in colour mode.
  markerColor: string;
  // Allowed hue difference from the marker colour, in degrees.
  hueTolerance: number;
  // Minimum colourfulness (0-255); greys, black and white are below it.
  minSaturation: number;
  // Black marker: how much darker than the surrounding paper ink must be.
  darkThreshold: number;
  // Lines thinner than this (grid, pencil, printing) are ignored, mm.
  minStrokeWidth: number;
  // Gaps in the traced line up to this size are bridged, mm.
  gapClosing: number;
  // Grows (+) or shrinks (-) the outline after tracing, mm.
  lineOffset: number;
  // Evens out hand wobble, mm.
  smoothing: number;
  // Tool axis in degrees (0 = along X), or undefined to find it from the outline.
  axisAngle?: number;
  // Make symmetric: mirror about the tool axis ("along", X) or the line
  // across it ("across", Y), keeping both outlines together.
  symmetry?: "none" | "along" | "across";
};

export const defaultTraceInkSettings = (): TraceInkSettings => ({
  markerType: MarkerType.AUTO,
  markerColor: "#1f4fd1",
  hueTolerance: 30,
  minSaturation: 60,
  darkThreshold: 25,
  minStrokeWidth: 0.4,
  gapClosing: 1.5,
  lineOffset: 0,
  smoothing: 0.3,
});

const MIN_VALUE = 35;

import { hexToRgb, hueDistance, rgbToHsv } from "./MarkerColor";
export { hexToRgb, hueDistance, rgbToHex, rgbToHsv } from "./MarkerColor";

const oddPixels = (mm: number, pixelsPerMm: number, minimum = 1) => {
  const size = Math.max(minimum, Math.round(mm * pixelsPerMm));
  return size % 2 == 0 ? size + 1 : size;
};

const ellipse = (size: number) =>
  cv.getStructuringElement(cv.MORPH_ELLIPSE, new cv.Size(size, size));

const rgbOf = (image: cv.Mat): cv.Mat => {
  const rgb = new cv.Mat();
  if (image.channels() == 4) cv.cvtColor(image, rgb, cv.COLOR_RGBA2RGB);
  else if (image.channels() == 1) cv.cvtColor(image, rgb, cv.COLOR_GRAY2RGB);
  else image.copyTo(rgb);
  return rgb;
};

const hsvOf = (image: cv.Mat): cv.Mat => {
  const rgb = rgbOf(image);
  const hsv = new cv.Mat();
  cv.cvtColor(rgb, hsv, cv.COLOR_RGB2HSV);
  rgb.delete();
  return hsv;
};

const openThinLines = (mask: cv.Mat, settings: TraceInkSettings, pixelsPerMm: number) => {
  if (settings.minStrokeWidth > 0) {
    const kernel = ellipse(oddPixels(settings.minStrokeWidth, pixelsPerMm, 1));
    cv.morphologyEx(mask, mask, cv.MORPH_OPEN, kernel);
    kernel.delete();
  }
};

// Marker lines are a few mm wide at most. A pixel only counts as ink when
// it is clearly more colourful than its surroundings (the mean over a
// window several times wider than a line), so paper tinted by warm light or
// shadow, or any other wide coloured area, is ignored however colourful it
// is. This is a top-hat on saturation.
export const MAX_STROKE_WIDTH = 6;
export const LOCAL_CONTRAST = 25;

const localSaturationOf = (hsv: cv.Mat, pixelsPerMm: number): cv.Mat => {
  const channels = new cv.MatVector();
  cv.split(hsv, channels);
  const saturation = channels.get(1);
  const mean = new cv.Mat();
  const size = oddPixels(2 * MAX_STROKE_WIDTH, pixelsPerMm, 9);
  cv.blur(saturation, mean, new cv.Size(size, size), new cv.Point(-1, -1), cv.BORDER_REPLICATE);
  saturation.delete();
  channels.delete();
  return mean;
};

const colorfulMaskOf = (
  hsv: cv.Mat,
  minSaturation: number,
  pixelsPerMm: number,
  hueOk?: Uint8Array
): cv.Mat => {
  const mask = new cv.Mat(hsv.rows, hsv.cols, cv.CV_8UC1, new cv.Scalar(0));
  const localMean = localSaturationOf(hsv, pixelsPerMm);
  const src = hsv.data;
  const local = localMean.data;
  const dst = mask.data;
  for (let i = 0, p = 0; i < dst.length; i++, p += 3) {
    const saturation = src[p + 1];
    if (
      saturation >= minSaturation &&
      saturation - local[i] >= LOCAL_CONTRAST &&
      src[p + 2] >= MIN_VALUE &&
      (!hueOk || hueOk[src[p]])
    ) {
      dst[i] = 255;
    }
  }
  localMean.delete();
  return mask;
};

// Fraction of the page that must be covered by bold colour for auto mode
// to treat it as a coloured marker line.
const MIN_COLOR_COVERAGE = 0.0002;

export type MarkerChoice = { type: MarkerType.COLOR; hue: number } | { type: MarkerType.DARK };

// Most common hue among thick, colourful strokes (opencv 0-180 scale).
export const dominantMarkerHueOf = (
  hsv: cv.Mat,
  settings: TraceInkSettings,
  pixelsPerMm: number
): number | undefined => {
  const mask = colorfulMaskOf(hsv, settings.minSaturation, pixelsPerMm);
  openThinLines(mask, settings, pixelsPerMm);
  const histogram = new Float64Array(180);
  let total = 0;
  const m = mask.data;
  const src = hsv.data;
  for (let i = 0, p = 0; i < m.length; i++, p += 3) {
    if (m[i]) {
      histogram[src[p]] += 1;
      total++;
    }
  }
  mask.delete();
  if (total < MIN_COLOR_COVERAGE * hsv.rows * hsv.cols) return undefined;
  let best = 0;
  let bestValue = -1;
  for (let h = 0; h < 180; h++) {
    let sum = 0;
    for (let d = -5; d <= 5; d++) sum += histogram[(h + d + 180) % 180];
    if (sum > bestValue) {
      bestValue = sum;
      best = h;
    }
  }
  return best;
};

export const markerChoiceOf = (
  image: cv.Mat,
  settings: TraceInkSettings,
  pixelsPerMm: number
): MarkerChoice => {
  if (settings.markerType == MarkerType.DARK || image.channels() == 1) {
    return { type: MarkerType.DARK };
  }
  if (settings.markerType == MarkerType.COLOR) {
    const { r, g, b } = hexToRgb(settings.markerColor);
    return { type: MarkerType.COLOR, hue: rgbToHsv(r, g, b).h };
  }
  const hsv = hsvOf(image);
  const hue = dominantMarkerHueOf(hsv, settings, pixelsPerMm);
  hsv.delete();
  return hue === undefined
    ? { type: MarkerType.DARK }
    : { type: MarkerType.COLOR, hue };
};

const colorInkOf = (
  image: cv.Mat,
  hue: number,
  settings: TraceInkSettings,
  pixelsPerMm: number
): cv.Mat => {
  const hsv = hsvOf(image);
  // Lookup table of accepted hues, so the per-pixel test stays cheap.
  const hueOk = new Uint8Array(180);
  for (let h = 0; h < 180; h++) {
    hueOk[h] = hueDistance(h, hue) <= settings.hueTolerance ? 1 : 0;
  }
  const mask = colorfulMaskOf(hsv, settings.minSaturation, pixelsPerMm, hueOk);
  hsv.delete();
  openThinLines(mask, settings, pixelsPerMm);
  return mask;
};

const darkInkOf = (
  image: cv.Mat,
  settings: TraceInkSettings,
  pixelsPerMm: number
): cv.Mat => {
  const gray = new cv.Mat();
  if (image.channels() == 4) cv.cvtColor(image, gray, cv.COLOR_RGBA2GRAY);
  else if (image.channels() == 3) cv.cvtColor(image, gray, cv.COLOR_RGB2GRAY);
  else image.copyTo(gray);
  const mask = new cv.Mat();
  // Compare with the local paper brightness, so uneven light and scanner
  // shading do not matter.
  cv.adaptiveThreshold(
    gray,
    mask,
    255,
    cv.ADAPTIVE_THRESH_MEAN_C,
    cv.THRESH_BINARY_INV,
    oddPixels(8, pixelsPerMm, 15),
    settings.darkThreshold
  );
  gray.delete();
  // Keep only strokes at least as wide as a marker line: grid lines,
  // pencil and printed text are thinner and disappear.
  openThinLines(mask, settings, pixelsPerMm);
  return mask;
};

// White where the traced marker line is, black elsewhere.
export const inkMaskOf = (
  image: cv.Mat,
  settings: TraceInkSettings,
  pixelsPerMm: number,
  choice: MarkerChoice = markerChoiceOf(image, settings, pixelsPerMm)
): cv.Mat => {
  const mask =
    choice.type == MarkerType.COLOR
      ? colorInkOf(image, choice.hue, settings, pixelsPerMm)
      : darkInkOf(image, settings, pixelsPerMm);
  if (settings.gapClosing > 0) {
    const kernel = ellipse(oddPixels(settings.gapClosing, pixelsPerMm, 3));
    cv.morphologyEx(mask, mask, cv.MORPH_CLOSE, kernel);
    kernel.delete();
  }
  return mask;
};

export type ToolAxis = { angle: number; center: { x: number; y: number }; length: number };

export type TracedOutlineResult =
  | { outlines: ContourOutline[]; axis?: ToolAxis }
  | { errorMessage: string };

// The tool's long axis (degrees, 0 = along X) and the middle of its extent
// in that frame, from a filled region.
export const toolAxisOf = (
  region: cv.Mat,
  angleOverride?: number,
  bounds?: { x: number; y: number; width: number; height: number }
): ToolAxis | undefined => {
  const m = cv.moments(region, true);
  if (m.m00 <= 0) return undefined;
  const angle =
    angleOverride ?? (0.5 * Math.atan2(2 * m.mu11, m.mu20 - m.mu02) * 180) / Math.PI;
  const rad = (angle * Math.PI) / 180;
  const u = { x: Math.cos(rad), y: Math.sin(rad) };
  const box = bounds ?? { x: 0, y: 0, width: region.cols, height: region.rows };
  const data = region.data;
  let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
  for (let y = box.y; y < box.y + box.height; y++) {
    const row = y * region.cols;
    for (let x = box.x; x < box.x + box.width; x++) {
      if (data[row + x] == 0) continue;
      const pu = x * u.x + y * u.y;
      const pv = -x * u.y + y * u.x;
      if (pu < minU) minU = pu;
      if (pu > maxU) maxU = pu;
      if (pv < minV) minV = pv;
      if (pv > maxV) maxV = pv;
    }
  }
  if (!Number.isFinite(minU)) return undefined;
  const cu = (minU + maxU) / 2;
  const cv_ = (minV + maxV) / 2;
  return {
    angle,
    center: { x: cu * u.x - cv_ * u.y, y: cu * u.y + cv_ * u.x },
    length: maxU - minU,
  };
};

// Mirrors the region about the tool axis or the line across it, through the
// middle of the tool, and keeps both (the union): nothing traced is lost, and
// a hole stays only where both sides have one.
const makeSymmetric = (region: cv.Mat, axis: ToolAxis, symmetry: "along" | "across") => {
  const rad = (axis.angle * Math.PI) / 180;
  // Mirror line direction: the axis itself, or at right angles to it.
  const d = symmetry == "along" ? { x: Math.cos(rad), y: Math.sin(rad) } : { x: -Math.sin(rad), y: Math.cos(rad) };
  const a = d.x * d.x - d.y * d.y;
  const b = 2 * d.x * d.y;
  const { x: cx, y: cy } = axis.center;
  // Reflection about a line through (cx, cy): p' = R (p - c) + c.
  const matrix = cv.matFromArray(2, 3, cv.CV_64F, [a, b, cx - a * cx - b * cy, b, -a, cy - b * cx + a * cy]);
  const mirrored = new cv.Mat();
  cv.warpAffine(region, mirrored, matrix, region.size(), cv.INTER_NEAREST, cv.BORDER_CONSTANT, new cv.Scalar(0));
  cv.bitwise_or(region, mirrored, region);
  mirrored.delete();
  matrix.delete();
};

type Hierarchy = { next: number; child: number; parent: number }[];

const hierarchyOf = (hierarchy: cv.Mat, count: number): Hierarchy => {
  const result: Hierarchy = [];
  for (let i = 0; i < count; i++) {
    const [next, , child, parent] = hierarchy.intPtr(0, i);
    result.push({ next, child, parent });
  }
  return result;
};

const childrenOf = (index: number, hierarchy: Hierarchy) => {
  const result: number[] = [];
  let child = hierarchy[index].child;
  while (child >= 0) {
    result.push(child);
    child = hierarchy[child].next;
  }
  return result;
};

// Outer edge and holes of a filled region mask.
const outlineOfRegion = (
  region: cv.Mat,
  reduce: (contour: cv.Mat) => cv.Mat
): ContourOutline | undefined => {
  const contours = new cv.MatVector();
  const hierarchyMat = new cv.Mat();
  cv.findContours(region, contours, hierarchyMat, cv.RETR_CCOMP, cv.CHAIN_APPROX_NONE);
  try {
    if (contours.size() == 0) return;
    const hierarchy = hierarchyOf(hierarchyMat, contours.size());
    let outer = -1;
    let outerArea = 0;
    for (let i = 0; i < contours.size(); i++) {
      if (hierarchy[i].parent >= 0) continue;
      const area = cv.contourArea(contours.get(i));
      if (area > outerArea) {
        outer = i;
        outerArea = area;
      }
    }
    if (outer < 0) return;
    const toPoints = (index: number) => {
      const reduced = reduce(contours.get(index));
      const points = pointsFrom(reduced);
      reduced.delete();
      return points;
    };
    return {
      outline: toPoints(outer),
      holes: childrenOf(outer, hierarchy).map(toPoints),
    };
  } finally {
    contours.delete();
    hierarchyMat.delete();
  }
};

export type TracedOutlineOptions = {
  pixelsPerMm: number;
  // Smallest tool outline, as a fraction of the image area.
  minOutlineArea: number;
  // Smallest traced hole, in mm².
  minHoleArea: number;
  reduce: (contour: cv.Mat) => cv.Mat;
};

// The tool edge is the inside edge of a traced ring (the pen rides against
// the tool), and the outside edge of a ring traced inside a hole. In the
// ink mask's contour tree: outer ink edge (level 0) → inside of the ring
// (level 1, a tool) → ink traced inside that tool (level 2, a hole).
export const tracedOutlinesOf = (
  ink: cv.Mat,
  settings: TraceInkSettings,
  options: TracedOutlineOptions
): TracedOutlineResult => {
  const { pixelsPerMm } = options;
  const contours = new cv.MatVector();
  const hierarchyMat = new cv.Mat();
  cv.findContours(ink, contours, hierarchyMat, cv.RETR_TREE, cv.CHAIN_APPROX_NONE);
  const count = contours.size();
  const hierarchy = hierarchyOf(hierarchyMat, count);
  const imageArea = ink.rows * ink.cols;
  const minArea = options.minOutlineArea * imageArea;
  const minHoleArea = options.minHoleArea * pixelsPerMm * pixelsPerMm;

  const regions: { area: number; outline: ContourOutline }[] = [];
  let largestInk = 0;
  let largestAxis: { area: number; axis: ToolAxis } | undefined;
  try {
    for (let top = 0; top < count; top++) {
      if (hierarchy[top].parent >= 0) continue;
      largestInk = Math.max(largestInk, cv.contourArea(contours.get(top)));
      for (const inside of childrenOf(top, hierarchy)) {
        const area = cv.contourArea(contours.get(inside));
        if (area < minArea) continue;

        const region = new cv.Mat(ink.rows, ink.cols, cv.CV_8UC1, new cv.Scalar(0));
        const fill = (index: number, value: number) => {
          const list = new cv.MatVector();
          list.push_back(contours.get(index));
          cv.drawContours(region, list, 0, new cv.Scalar(value), cv.FILLED);
          list.delete();
        };
        fill(inside, 255);
        for (const hole of childrenOf(inside, hierarchy)) {
          if (cv.contourArea(contours.get(hole)) >= minHoleArea) fill(hole, 0);
        }

        const axis = toolAxisOf(region, settings.axisAngle, cv.boundingRect(contours.get(inside)));
        if (axis && settings.symmetry && settings.symmetry != "none") {
          makeSymmetric(region, axis, settings.symmetry);
        }
        if (axis && (!largestAxis || area > largestAxis.area)) largestAxis = { area, axis };

        if (settings.smoothing > 0) {
          const sigma = Math.max(0.5, settings.smoothing * pixelsPerMm);
          // Large blurs (up to 10 mm) run on a scaled-down copy: blur time grows with the radius.
          const factor = Math.max(1, Math.floor(sigma / 4));
          if (factor > 1) {
            const small = new cv.Mat();
            const size = region.size();
            cv.resize(region, small, new cv.Size(Math.max(1, Math.round(size.width / factor)), Math.max(1, Math.round(size.height / factor))), 0, 0, cv.INTER_AREA);
            cv.GaussianBlur(small, small, new cv.Size(0, 0), sigma / factor);
            cv.resize(small, region, size, 0, 0, cv.INTER_LINEAR);
            small.delete();
          } else {
            cv.GaussianBlur(region, region, new cv.Size(0, 0), sigma);
          }
          cv.threshold(region, region, 127, 255, cv.THRESH_BINARY);
        }
        if (settings.lineOffset != 0) {
          const radius = Math.round(Math.abs(settings.lineOffset) * pixelsPerMm);
          if (radius > 0) {
            const kernel = ellipse(radius * 2 + 1);
            if (settings.lineOffset > 0) cv.dilate(region, region, kernel);
            else cv.erode(region, region, kernel);
            kernel.delete();
          }
        }

        const outline = outlineOfRegion(region, options.reduce);
        region.delete();
        if (outline) regions.push({ area, outline });
      }
    }
  } finally {
    contours.delete();
    hierarchyMat.delete();
  }

  if (regions.length == 0) {
    return {
      errorMessage:
        largestInk > minArea * 0.05
          ? "The traced line is not closed. Increase gap closing, or close the gap on the paper."
          : "No traced line found. Check the marker colour or darkness settings.",
    };
  }
  return {
    outlines: regions.sort((a, b) => b.area - a.area).map((it) => it.outline),
    axis: largestAxis?.axis,
  };
};
