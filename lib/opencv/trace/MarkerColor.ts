// Colour helpers for traced-line detection that need no OpenCV, so the
// calibration page can show and pick the marker colour directly.

export const hexToRgb = (hex: string) => {
  const value = hex.replace("#", "");
  const full =
    value.length == 3
      ? value
          .split("")
          .map((it) => it + it)
          .join("")
      : value;
  const n = Number.parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
};

export const rgbToHex = (r: number, g: number, b: number) =>
  "#" +
  [r, g, b]
    .map((it) => Math.round(Math.min(255, Math.max(0, it))).toString(16).padStart(2, "0"))
    .join("");

// Hue in OpenCV's 0-180 scale, saturation and value in 0-255.
export const rgbToHsv = (r: number, g: number, b: number) => {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  let hue = 0;
  if (delta > 0) {
    if (max == r) hue = ((g - b) / delta) % 6;
    else if (max == g) hue = (b - r) / delta + 2;
    else hue = (r - g) / delta + 4;
  }
  hue = (hue * 60 + 360) % 360;
  return {
    h: hue / 2,
    s: max == 0 ? 0 : (delta / max) * 255,
    v: max,
  };
};

// Circular difference between two OpenCV hues (0-180 scale), in degrees.
export const hueDistance = (a: number, b: number) => {
  const d = Math.abs(a - b) % 180;
  return Math.min(d, 180 - d) * 2;
};

const HUE_NAMES: [number, string][] = [
  [10, "red"],
  [40, "orange"],
  [70, "yellow"],
  [160, "green"],
  [200, "cyan"],
  [260, "blue"],
  [290, "purple"],
  [335, "pink"],
  [360, "red"],
];

// Plain-language name of a colour, for messages.
export const colorNameOf = (hex: string) => {
  const { r, g, b } = hexToRgb(hex);
  const { h, s, v } = rgbToHsv(r, g, b);
  if (v < 50) return "black";
  if (s < 40) return v > 200 ? "white" : "grey";
  const degrees = h * 2;
  return HUE_NAMES.find(([limit]) => degrees < limit)?.[1] ?? "red";
};

const MIN_VALUE = 35;

export type DetectedMarker = {
  hex: string;
  // Share of the sampled pixels that are marker-coloured.
  coverage: number;
};

// The most common bold colour on the page and its average RGB. Samples
// every `stride`-th pixel in each direction. Undefined when there is too
// little colour to be a marker line.
export const dominantMarkerColorOf = (
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  minSaturation: number,
  // Window for the local saturation mean, in pixels (several times the
  // width of a marker line). See LOCAL_CONTRAST in TracedLine.
  window = 0,
  localContrast = 25
): DetectedMarker | undefined => {
  const count = width * height;
  const hue = new Uint8Array(count);
  const saturation = new Uint8Array(count);
  const value = new Uint8Array(count);
  for (let i = 0, p = 0; i < count; i++, p += 4) {
    const hsv = rgbToHsv(rgba[p], rgba[p + 1], rgba[p + 2]);
    hue[i] = Math.floor(hsv.h) % 180;
    saturation[i] = hsv.s;
    value[i] = hsv.v;
  }
  // Integral image of saturation for the local mean.
  const integral = new Float64Array((width + 1) * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      row += saturation[y * width + x];
      integral[(y + 1) * (width + 1) + x + 1] = integral[y * (width + 1) + x + 1] + row;
    }
  }
  const half = Math.max(1, Math.floor(window / 2));
  const localMean = (x: number, y: number) => {
    const x0 = Math.max(0, x - half);
    const y0 = Math.max(0, y - half);
    const x1 = Math.min(width, x + half + 1);
    const y1 = Math.min(height, y + half + 1);
    const sum =
      integral[y1 * (width + 1) + x1] -
      integral[y0 * (width + 1) + x1] -
      integral[y1 * (width + 1) + x0] +
      integral[y0 * (width + 1) + x0];
    return sum / ((x1 - x0) * (y1 - y0));
  };
  const isInk = (i: number, x: number, y: number) =>
    saturation[i] >= minSaturation &&
    value[i] >= MIN_VALUE &&
    (window <= 0 || saturation[i] - localMean(x, y) >= localContrast);

  const histogram = new Float64Array(180);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      if (isInk(i, x, y)) histogram[hue[i]]++;
    }
  }
  let best = 0;
  let bestCount = -1;
  for (let h = 0; h < 180; h++) {
    let sum = 0;
    for (let d = -5; d <= 5; d++) sum += histogram[(h + d + 180) % 180];
    if (sum > bestCount) {
      bestCount = sum;
      best = h;
    }
  }
  const coverage = count > 0 ? bestCount / count : 0;
  if (coverage < 0.0002) return undefined;
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      if (hueDistance(hue[i], best) <= 20 && isInk(i, x, y)) {
        const p = i * 4;
        r += rgba[p];
        g += rgba[p + 1];
        b += rgba[p + 2];
        n++;
      }
    }
  }
  return n > 0 ? { hex: rgbToHex(r / n, g / n, b / n), coverage } : undefined;
};

// The most colourful pixel in a small square around (x, y): a click on a
// thin line rarely lands on its centre.
export const sampleMarkerColorAt = (
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  x: number,
  y: number,
  radius = 5
): string => {
  let best = -1;
  let hex = "#000000";
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const px = Math.round(x + dx);
      const py = Math.round(y + dy);
      if (px < 0 || py < 0 || px >= width || py >= height) continue;
      const p = (py * width + px) * 4;
      const { s, v } = rgbToHsv(rgba[p], rgba[p + 1], rgba[p + 2]);
      // Prefer colourful, then dark (a black marker on white paper).
      const score = s * 2 + (255 - v);
      if (score > best) {
        best = score;
        hex = rgbToHex(rgba[p], rgba[p + 1], rgba[p + 2]);
      }
    }
  }
  return hex;
};
