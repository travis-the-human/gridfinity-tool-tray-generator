import * as cv from "@techstark/opencv-js";
import Point from "@/lib/data/Point";
import { areaOf, largestQuadOf } from "./LargestQuad";

// Fallback paper finder for photos where edge detection fails, e.g. a white
// sheet on light, grainy wood. It looks for the largest bright, colourless
// area instead of edges, then fits the 4-cornered shape with the largest area
// to that area's convex hull. Returns corners in image pixels, or undefined.

const MIN_AREA_FRACTION = 0.15;
const MAX_HULL_POINTS = 24;

const pointsOfMat = (mat: cv.Mat): Point[] => {
  const result: Point[] = [];
  for (let i = 0; i < mat.rows; i++) {
    result.push({ x: mat.data32S[i * 2], y: mat.data32S[i * 2 + 1] });
  }
  return result;
};

export const findBrightPaper = (rgba: cv.Mat): Point[] | undefined => {
  const mats: cv.Mat[] = [];
  const track = <T extends cv.Mat>(mat: T): T => {
    mats.push(mat);
    return mat;
  };
  const channels = new cv.MatVector();
  try {
    cv.split(rgba, channels);
    const r = channels.get(0);
    const g = channels.get(1);
    const b = channels.get(2);
    mats.push(r, g, b);
    const min = track(new cv.Mat());
    const max = track(new cv.Mat());
    cv.min(r, g, min);
    cv.min(min, b, min);
    cv.max(r, g, max);
    cv.max(max, b, max);
    // Whiteness: bright and colourless. Saturating 8-bit maths clips at 0.
    const range = track(new cv.Mat());
    cv.subtract(max, min, range);
    const white = track(new cv.Mat());
    cv.subtract(min, range, white);
    cv.GaussianBlur(white, white, new cv.Size(5, 5), 0);

    const mask = track(new cv.Mat());
    const otsu = cv.threshold(white, mask, 0, 255, cv.THRESH_BINARY + cv.THRESH_OTSU);
    // A lower cut keeps shadowed parts of the sheet, which stay colourless.
    cv.threshold(white, mask, otsu * 0.6, 255, cv.THRESH_BINARY);

    const size = Math.max(rgba.cols, rgba.rows);
    const k = Math.max(3, Math.round(size / 150)) | 1;
    const kernel = track(cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(k, k)));
    cv.morphologyEx(mask, mask, cv.MORPH_OPEN, kernel);
    cv.morphologyEx(mask, mask, cv.MORPH_CLOSE, kernel);

    const contours = new cv.MatVector();
    const hierarchy = track(new cv.Mat());
    try {
      cv.findContours(mask, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);
      let bestIndex = -1;
      let bestArea = 0;
      for (let i = 0; i < contours.size(); i++) {
        const contour = contours.get(i);
        const area = cv.contourArea(contour);
        contour.delete();
        if (area > bestArea) {
          bestArea = area;
          bestIndex = i;
        }
      }
      if (bestIndex < 0 || bestArea < rgba.cols * rgba.rows * MIN_AREA_FRACTION) {
        return undefined;
      }
      const largest = track(contours.get(bestIndex));
      const hull = track(new cv.Mat());
      cv.convexHull(largest, hull, false, true);
      const perimeter = cv.arcLength(hull, true);
      let epsilon = 0.002;
      let points: Point[] = [];
      for (let i = 0; i < 20; i++) {
        const approx = new cv.Mat();
        cv.approxPolyDP(hull, approx, epsilon * perimeter, true);
        points = pointsOfMat(approx);
        approx.delete();
        if (points.length <= MAX_HULL_POINTS) break;
        epsilon *= 1.5;
      }
      const quad = largestQuadOf(points);
      // The quad should cover nearly all of the bright area, otherwise it is
      // not a sheet.
      if (!quad || areaOf(quad) < bestArea * 0.9) return undefined;
      return quad;
    } finally {
      contours.delete();
    }
  } finally {
    channels.delete();
    mats.forEach((it) => it.delete());
  }
};
