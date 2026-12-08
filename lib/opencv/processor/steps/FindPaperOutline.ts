import * as cv from "@techstark/opencv-js";
import ProcessingStep, {
  Process,
  ProcessFunctionResult,
} from "./ProcessingFunction";
import ColorSpace from "../../util/ColorSpace";
import { paperContoursOf, smoothOf } from "../../util/contours/Contours";
import StepName from "./StepName";
import ContourPoints, { pointsFrom } from "@/lib/data/contour/ContourPoints";
import { drawAllContours } from "../../util/contours/Drawing";
import PreviousData from "../PreviousData";
import Point from "@/lib/data/Point";
import {
  isQuadrilateral,
  orderReferenceCorners,
  refineCorners,
  toImagePixels,
} from "../ManualCorners";
import { contourShapeOf } from "../../util/contours/Drawing";

interface ContourResult {
  index: number;
  area: number;
  points: ContourPoints;
}

type FindPaperOutlineSettings = {
  filterSimilarOutlines: boolean;
  similarityThreshold: number;
  manualCorners: Point[];
  refineManualCorners: boolean;
};

const PAPER_NOT_FOUND_MESSAGE =
  'Paper contours not found! Ensure that the paper outline is fully visible and uninterrupted in "Adaptive Threshold" step!';

const findPaperOutline: Process<FindPaperOutlineSettings> = async (
  image: cv.Mat,
  settings: FindPaperOutlineSettings,
  previous: PreviousData
): Promise<ProcessFunctionResult> => {
  if (isQuadrilateral(settings.manualCorners)) {
    return manualPaperOutline(image, settings, previous);
  }
  const imageContours = paperContoursOf(image);

  const contours = imageContours.contours;

  const possibleOutlines = findPaperOutlines(
    contours,
    paperOutlineThreshold(image)
  );

  if (possibleOutlines.length == 0) {
    return { errorMessage: PAPER_NOT_FOUND_MESSAGE };
  }

  const filteredOutlines = settings.filterSimilarOutlines
    ? filterOutlines(
        possibleOutlines,
        image.size(),
        settings.similarityThreshold
      )
    : possibleOutlines;

  const result = drawAllContours(
    image.size(),
    imageContours,
    filteredOutlines.map((it) => it.index)
  );

  imageContours.delete();

  const resultPoints = filteredOutlines
    .sort((a, b) => (a.area > b.area ? -1 : 1))
    .map((it) => it.points)
    .map((it) => {
      return { outline: it };
    });
  return { image: result, contours: resultPoints };
};

// Reference rectangle picked by the user (grid mat, tiled sheet, any object
// of known size) replaces automatic paper edge detection.
const manualPaperOutline = async (
  image: cv.Mat,
  settings: FindPaperOutlineSettings,
  previous: PreviousData
): Promise<ProcessFunctionResult> => {
  let corners = toImagePixels(settings.manualCorners, image.cols, image.rows);
  if (settings.refineManualCorners) {
    const gray = await previous.intermediateImageOf(StepName.GRAY_SCALE);
    try {
      corners = refineCorners(gray, corners);
    } finally {
      gray.delete();
    }
  }
  corners = orderReferenceCorners(corners);
  const outline = { points: corners };
  const result = contourShapeOf([
    { points: corners.map((it) => ({ x: Math.round(it.x), y: Math.round(it.y) })) },
  ])
    .withStrokeWidth(Math.max(2, Math.round(image.cols / 400)))
    .drawImageOfSize(image.size());
  return { image: result, contours: [{ outline }] };
};

const paperOutlineThreshold = (image: cv.Mat) => {
  const paperAreaThreshold = 0.15;
  const { width, height } = image.size();
  return width * height * paperAreaThreshold;
};

const findPaperOutlines = (
  contours: cv.MatVector,
  paperAreaThreshold: number
): ContourResult[] => {
  const result = [];
  for (let i = 0; i < contours.size(); ++i) {
    const contour = contours.get(i);
    if (contour.rows >= 4) {
      const calculatedArea = cv.contourArea(contour);
      if (calculatedArea > paperAreaThreshold) {
        const smoothedContour = smoothOf(contour, 0.02);
        if (smoothedContour.rows == 4) {
          result.push({
            index: i,
            area: calculatedArea,
            points: pointsFrom(smoothedContour),
          });
        }
        smoothedContour.delete();
      }
    }
  }
  return result;
};

const filterOutlines = (
  outlines: ContourResult[],
  imageSize: cv.Size,
  similarityThreshold: number = 0.01
): ContourResult[] => {
  const { width, height } = imageSize;
  const distanceThreshold = Math.max(width, height) * similarityThreshold;
  const areaThreshold = width * height * similarityThreshold;

  const result: ContourResult[] = [];

  outlines.forEach((it) => {
    const similarOutlines = outlines
      .filter(
        (outline) =>
          Math.abs(outline.points.points[0].x - it.points.points[0].x) <
            distanceThreshold &&
          Math.abs(outline.points.points[0].y - it.points.points[0].y) <
            distanceThreshold
      )
      .filter((outline) => Math.abs(outline.area - it.area) < areaThreshold);
    if (similarOutlines.length != 0) {
      const smallestOutline = smallestAreaOf(similarOutlines);
      if (!result.includes(smallestOutline)) {
        result.push(smallestOutline);
      }
    } else {
      result.push(it);
    }
  });
  return result;
};

const smallestAreaOf = (contours: ContourResult[]): ContourResult => {
  let smallestContour = contours[0];
  contours.forEach((it) => {
    if (it.area < smallestContour.area) {
      smallestContour = it;
    }
  });
  return smallestContour;
};

const findPaperOutlineStep: ProcessingStep<FindPaperOutlineSettings> = {
  name: StepName.FIND_PAPER_OUTLINE,
  settings: {
    filterSimilarOutlines: true,
    similarityThreshold: 0.01,
    manualCorners: [],
    refineManualCorners: true,
  },
  config: {
    filterSimilarOutlines: {
      type: "checkbox",
      tooltip: "Filters similar outlines returning the smallest one",
    },
    similarityThreshold: {
      type: "number",
      min: 0,
      max: 1,
      step: 0.01,
      tooltip: "Similarity threshold in percentage based on image pixel count",
    },
    refineManualCorners: {
      type: "checkbox",
      tooltip:
        "Snap the clicked reference points to the nearest grid intersection or corner",
      display: (settings) =>
        isQuadrilateral(settings[StepName.FIND_PAPER_OUTLINE]?.manualCorners),
    },
  },
  imageColorSpace: () => ColorSpace.GRAY_SCALE,
  process: findPaperOutline,
};

export default findPaperOutlineStep;
