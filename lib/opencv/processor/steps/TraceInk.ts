import * as cv from "@techstark/opencv-js";
import ProcessingStep, {
  Process,
  ProcessFunctionResult,
} from "./ProcessingFunction";
import ColorSpace from "../../util/ColorSpace";
import StepName from "./StepName";
import PreviousData from "../PreviousData";
import Options from "@/lib/utils/Options";
import { paperDimensionsOf } from "../../PaperSettings";
import {
  MarkerType,
  TraceInkSettings,
  defaultTraceInkSettings,
  inkMaskOf,
} from "../../trace/TracedLine";
import { isEraseStroke, strokePointsOf } from "../../trace/InkStroke";

export const markerTypeOptionsFor = (dictionary: any) =>
  Options.of(MarkerType).withTranslation(dictionary, "markerType");

export const pixelsPerMmOfPaper = (image: cv.Mat, previous: PreviousData) => {
  const extractSettings = previous.settingsOf(StepName.EXTRACT_PAPER);
  if (!extractSettings?.paperSettings) {
    return 1;
  }
  const { width } = paperDimensionsOf(extractSettings.paperSettings);
  return image.cols / width;
};

// Turns the squared-up page into a mask of the hand-traced marker line.
const traceInk: Process<TraceInkSettings> = async (
  image: cv.Mat,
  settings: TraceInkSettings,
  previous: PreviousData
): Promise<ProcessFunctionResult> => {
  if (settings.markerType == MarkerType.COLOR && image.channels() == 1) {
    return {
      errorMessage:
        "The page image has no colour. Set the paper step to not reuse the blur image, or use the dark marker type.",
    };
  }
  const pixelsPerMm = pixelsPerMmOfPaper(image, previous);
  const mask = inkMaskOf(image, settings, pixelsPerMm);
  // Strokes drawn by hand, in order: lines and pencil add ink, the eraser
  // removes it (thick cv.line segments have round ends).
  (settings.strokes ?? []).forEach((stroke) => {
    const thickness = Math.max(1, Math.round(stroke.width * pixelsPerMm));
    const color = new cv.Scalar(isEraseStroke(stroke) ? 0 : 255);
    const points = strokePointsOf(stroke).map(
      (p) => new cv.Point(Math.round(p.x * mask.cols), Math.round(p.y * mask.rows))
    );
    if (points.length == 1) {
      cv.circle(mask, points[0], Math.max(1, Math.round(thickness / 2)), color, -1, cv.LINE_8);
    }
    for (let i = 1; i < points.length; i++) {
      cv.line(mask, points[i - 1], points[i], color, thickness, cv.LINE_8);
    }
  });
  return { image: mask };
};

const traceInkStep: ProcessingStep<TraceInkSettings> = {
  name: StepName.TRACE_INK,
  settings: defaultTraceInkSettings(),
  config: {
    markerType: {
      type: "select",
      optionsFunction: markerTypeOptionsFor,
    },
    markerColor: {
      type: "color",
      display: (settings) =>
        settings[StepName.TRACE_INK]?.markerType == MarkerType.COLOR,
    },
    hueTolerance: {
      type: "number",
      min: 5,
      max: 90,
      step: 1,
      display: (settings) =>
        settings[StepName.TRACE_INK]?.markerType != MarkerType.DARK,
    },
    minSaturation: {
      type: "number",
      min: 10,
      max: 250,
      step: 1,
      display: (settings) =>
        settings[StepName.TRACE_INK]?.markerType != MarkerType.DARK,
    },
    darkThreshold: {
      type: "number",
      min: 2,
      max: 120,
      step: 1,
      display: (settings) =>
        settings[StepName.TRACE_INK]?.markerType != MarkerType.COLOR,
    },
    minStrokeWidth: { type: "number", min: 0, max: 5, step: 0.05 },
    gapClosing: { type: "number", min: 0, max: 10, step: 0.1 },
    lineOffset: { type: "number", min: -5, max: 5, step: 0.05 },
    smoothing: { type: "number", min: 0, max: 10, step: 0.05 },
  },
  imageColorSpace: () => ColorSpace.GRAY_SCALE,
  process: traceInk,
};

export default traceInkStep;
