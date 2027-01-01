import * as cv from "@techstark/opencv-js";

// Set from the page's theme (--paper-outline, --trace-outline) when the
// worker starts; workers can't read CSS themselves.
let colors = { paper: [11, 87, 208], trace: [179, 38, 30] };

export type DrawingColors = { paper: number[]; trace: number[] };

export const setDrawingColors = (value: DrawingColors) => {
  colors = value;
};

export const paperOutlineColor = () => new cv.Scalar(...colors.paper);
export const traceOutlineColor = () => new cv.Scalar(...colors.trace);
