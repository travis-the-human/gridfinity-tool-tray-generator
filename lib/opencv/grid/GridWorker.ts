import * as cv from "@techstark/opencv-js";
import * as Comlink from "comlink";
import { NormalizedGridDetection, detectGrid } from "./GridDetector";

const initialized = new Promise<void>((resolve) => {
  // @ts-ignore
  if (typeof cv.Mat == "function") resolve();
  // @ts-ignore
  else cv.onRuntimeInitialized = () => resolve();
});

const detect = async (imageData: ImageData): Promise<NormalizedGridDetection> => {
  await initialized;
  const image = cv.matFromImageData(imageData);
  try {
    return detectGrid(image);
  } finally {
    image.delete();
  }
};

export type GridWorkerApi = { detect: typeof detect };

Comlink.expose({ detect });
