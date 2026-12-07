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
import { inSettings } from "../../Settings";

export enum GridLineColor {
  DARK = "dark",
  LIGHT = "light",
  BOTH = "both",
}

export const gridLineColorOptionsFor = (dictionary: any) =>
  Options.of(GridLineColor).withTranslation(dictionary, "gridLineColor");

export type RemoveGridLinesSettings = {
  removeGridLines: boolean;
  gridLineWidth: number;
  gridLineColor: GridLineColor;
};

export const kernelSizeFor = (lineWidthMm: number, pixelsPerMm: number) => {
  // Kernel must be wider than the line itself; 1.5x covers blur and
  // slight perspective error left after warping.
  const size = Math.ceil(lineWidthMm * pixelsPerMm * 1.5);
  const odd = size % 2 == 0 ? size + 1 : size;
  return Math.max(3, odd);
};

const pixelsPerMmOf = (image: cv.Mat, previous: PreviousData) => {
  const extractSettings = previous.settingsOf(StepName.EXTRACT_PAPER);
  if (!extractSettings?.paperSettings) {
    return 1;
  }
  const { width } = paperDimensionsOf(extractSettings.paperSettings);
  return image.cols / width;
};

// Runs before the object blur, but when the paper blur is reused the image
// arrives already blurred, which widens every line by about the blur size.
const earlierBlurOf = (previous: PreviousData) => {
  const settings: any = {
    [StepName.EXTRACT_PAPER]: previous.settingsOf(StepName.EXTRACT_PAPER),
  };
  if (!settings[StepName.EXTRACT_PAPER]) return 0;
  if (!inSettings(settings).isBlurReused()) return 0;
  const blurWidth = previous.settingsOf(StepName.BLUR)?.blurWidth ?? 0;
  return blurWidth + (blurWidth % 2);
};

const removeGridLines: Process<RemoveGridLinesSettings> = async (
  image: cv.Mat,
  settings: RemoveGridLinesSettings,
  previous: PreviousData
): Promise<ProcessFunctionResult> => {
  const result = new cv.Mat();
  if (!settings.removeGridLines) {
    image.copyTo(result);
    return { image: result };
  }

  const size =
    kernelSizeFor(settings.gridLineWidth, pixelsPerMmOf(image, previous)) +
    earlierBlurOf(previous);
  const kernel = cv.getStructuringElement(
    cv.MORPH_RECT,
    new cv.Size(size, size)
  );

  // Closing erases thin dark features, opening erases thin light ones.
  // Large shapes (the object) survive both with only their sharp
  // corners slightly rounded.
  switch (settings.gridLineColor) {
    case GridLineColor.DARK:
      cv.morphologyEx(image, result, cv.MORPH_CLOSE, kernel);
      break;
    case GridLineColor.LIGHT:
      cv.morphologyEx(image, result, cv.MORPH_OPEN, kernel);
      break;
    case GridLineColor.BOTH: {
      const intermediate = new cv.Mat();
      cv.morphologyEx(image, intermediate, cv.MORPH_CLOSE, kernel);
      cv.morphologyEx(intermediate, result, cv.MORPH_OPEN, kernel);
      intermediate.delete();
      break;
    }
  }
  kernel.delete();
  return { image: result };
};

const removeGridLinesStep: ProcessingStep<RemoveGridLinesSettings> = {
  name: StepName.REMOVE_GRID_LINES,
  settings: {
    removeGridLines: false,
    gridLineWidth: 1,
    gridLineColor: GridLineColor.DARK,
  },
  config: {
    removeGridLines: {
      type: "checkbox",
      tooltip:
        "Erase the printed lines of a grid background or cutting mat before looking for the object",
    },
    gridLineWidth: {
      type: "number",
      min: 0.1,
      max: 10,
      step: 0.1,
      tooltip:
        "Approximate line thickness in mm. Object details thinner than this are erased too.",
    },
    gridLineColor: {
      type: "select",
      optionsFunction: gridLineColorOptionsFor,
    },
  },
  imageColorSpace: () => ColorSpace.GRAY_SCALE,
  process: removeGridLines,
};

export default removeGridLinesStep;
