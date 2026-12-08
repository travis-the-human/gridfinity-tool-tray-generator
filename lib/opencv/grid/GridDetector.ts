import * as cv from "@techstark/opencv-js";
import Point from "@/lib/data/Point";
import { refineCorner } from "../processor/ManualCorners";
import {
  GridDetectionResult,
  dedupePoints,
  detectGridFromPoints,
} from "./GridLattice";

// Detection runs on a reduced copy: crossings stay several pixels apart
// for any grid the user could reasonably measure from, and corner search
// over a full 4K photo would be needlessly slow.
const DETECTION_SIZE = 1600;
const MAX_CANDIDATES = 6000;

export type NormalizedGridDetection = GridDetectionResult & {
  // Fit error as a fraction of one grid square, independent of pitch.
  relativeError?: number;
};

const grayOf = (image: cv.Mat): cv.Mat => {
  const gray = new cv.Mat();
  if (image.channels() == 4) cv.cvtColor(image, gray, cv.COLOR_RGBA2GRAY);
  else if (image.channels() == 3) cv.cvtColor(image, gray, cv.COLOR_RGB2GRAY);
  else image.copyTo(gray);
  return gray;
};

export const candidatesOf = (gray: cv.Mat): Point[] => {
  const blurred = new cv.Mat();
  const corners = new cv.Mat();
  const mask = new cv.Mat();
  try {
    cv.GaussianBlur(gray, blurred, new cv.Size(0, 0), 1.2);
    cv.goodFeaturesToTrack(
      blurred,
      corners,
      MAX_CANDIDATES,
      0.01,
      4,
      mask,
      5,
      false,
      0.04
    );
    const raw: Point[] = [];
    for (let k = 0; k < corners.rows; k++) {
      raw.push({ x: corners.data32F[k * 2], y: corners.data32F[k * 2 + 1] });
    }
    const image = { data: blurred.data, width: blurred.cols, height: blurred.rows };
    const refined = raw
      .map((p) => {
        const q = refineCorner(image, p, 6, 20);
        return Math.hypot(q.x - p.x, q.y - p.y) <= 8 ? q : undefined;
      })
      .filter((p): p is Point => !!p);
    return dedupePoints(refined, 2.5);
  } finally {
    blurred.delete();
    corners.delete();
    mask.delete();
  }
};

export const detectGrid = (image: cv.Mat): NormalizedGridDetection => {
  const gray = grayOf(image);
  const small = new cv.Mat();
  try {
    const scale = Math.min(1, DETECTION_SIZE / Math.max(gray.cols, gray.rows));
    if (scale < 1) {
      cv.resize(gray, small, new cv.Size(0, 0), scale, scale, cv.INTER_AREA);
    } else {
      gray.copyTo(small);
    }
    const points = candidatesOf(small);
    const result = detectGridFromPoints(points, small.cols, small.rows);
    if (!result.found) return result;
    const normalize = (p: Point) => ({ x: p.x / small.cols, y: p.y / small.rows });
    return {
      ...result,
      corners: result.corners.map(normalize),
      inliers: result.inliers.map(normalize),
      relativeError: result.rmsError / result.stepLength,
    };
  } finally {
    gray.delete();
    small.delete();
  }
};
