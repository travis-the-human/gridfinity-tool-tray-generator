import * as cv from "@techstark/opencv-js";
import ProcessingStep, {
  Process,
  ProcessFunctionResult,
} from "./ProcessingFunction";
import ColorSpace from "../../util/ColorSpace";
import StepName from "./StepName";
import { scaleFactorOf } from "../ImageWarper";
import { paperDimensionsOf } from "../../PaperSettings";
import {
  ContourOutline,
  modifyContour,
  modifyContourList,
} from "@/lib/data/contour/ContourPoints";
import { drawContourOutlines } from "../../util/contours/Drawing";
import PreviousData from "../PreviousData";
import { mergedOutline, mergeTargetsOf } from "@/lib/data/contour/MergeOutlines";
import { pixelsPerMmOfPaper } from "./TraceInk";

// Outlines closer than this (about a marker line) count as touching.
const MERGE_GAP_MM = 4;

type FilterObjectSettings = {
  objectIndexes: number[];
  // Inner areas ("outline:hole" indexes) to pocket instead of keeping as
  // raised islands.
  removedHoles?: string[];
};

const filterObjects: Process<FilterObjectSettings> = async (
  image: cv.Mat,
  settings: FilterObjectSettings,
  previous: PreviousData
): Promise<ProcessFunctionResult> => {
  const outlines = previous.contoursOf(StepName.FIND_OBJECT_OUTLINES);
  if (!outlines || outlines.length == 0) {
    const result = new cv.Mat();
    image.copyTo(result);
    return {
      image: result,
      contours: [],
    };
  }

  const objectIndexes = settings.objectIndexes;
  const removed = settings.removedHoles ?? [];
  const withHoles = outlines.map((outline, i) => ({
    ...outline,
    holes: (outline.holes ?? []).filter((_, h) => !removed.includes(`${i}:${h}`)),
  }));
  // Traced lines: unticked outlines touching a ticked one (an area split off
  // by a drawn line) are pocketed with it.
  const traced = previous.settingsOf(StepName.INPUT)?.tracedLine === true;
  const maxGap = MERGE_GAP_MM * pixelsPerMmOfPaper(image, previous);
  const targets = traced
    ? mergeTargetsOf(withHoles, objectIndexes, maxGap)
    : withHoles.map(() => undefined);
  const filteredContours = [];
  for (let i = 0; i < withHoles.length; i++) {
    if (objectIndexes.length == 0 || objectIndexes.includes(i)) {
      const extras = withHoles.filter((_, j) => targets[j] == i);
      filteredContours.push(mergedOutline(withHoles[i], extras, maxGap));
    }
  }

  const resultImage = drawContourOutlines(filteredContours, image.size());
  const scaleFactor = await scaleFactorFrom(previous);

  const scaledContours = filteredContours.map((it) =>
    scaledResultOf(it, scaleFactor)
  );
  return {
    image: resultImage,
    contours: scaledContours,
  };
};

const scaledResultOf = (
  contour: ContourOutline,
  scaleFactor: number
): ContourOutline => {
  const holes = contour.holes ? contour.holes : [];
  const scaledHoles = modifyContourList(holes).scalePoints(1 / scaleFactor);
  const scaledOutline = modifyContour(contour.outline).scalePoints(
    1 / scaleFactor
  );
  return {
    outline: scaledOutline,
    holes: scaledHoles,
  };
};

const scaleFactorFrom = async (previous: PreviousData) => {
  const paperDimensions = paperDimensionsOf(
    previous.settingsOf(StepName.EXTRACT_PAPER).paperSettings
  );
  const inputImage = await previous.intermediateImageOf(StepName.RESIZE_IMAGE);
  const imageSize = inputImage.size();
  const result = scaleFactorOf(imageSize, paperDimensions);
  inputImage.delete();
  return result;
};

const filterObjectsStep: ProcessingStep<FilterObjectSettings> = {
  name: StepName.FILTER_OBJECTS,
  settings: {
    objectIndexes: [],
    removedHoles: [],
  },
  config: {
    objectIndexes: {
      type: "objectOutlineFilter",
    },
  },
  imageColorSpace: () => ColorSpace.RGB,
  process: filterObjects,
};

export default filterObjectsStep;
