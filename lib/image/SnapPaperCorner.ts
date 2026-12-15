// Snaps a clicked point to the nearby corner of a sheet of paper.
//
// Works on an RGBA window of the image around the click. Paper is told from
// the background by its "whiteness" (the darkest of R, G and B: high for
// white paper, low for wood, carpet or a dark table), thresholded with
// Otsu's method inside the window. The paper region is the bright area on
// the side towards the middle of the sheet, and its corner is the paper
// pixel furthest along the direction from the middle of the sheet to the
// click.

export type Vector = { x: number; y: number };

const otsuThreshold = (values: Uint8Array) => {
  const histogram = new Array(256).fill(0);
  values.forEach((it) => histogram[it]++);
  const total = values.length;
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * histogram[i];
  let sumBackground = 0;
  let weightBackground = 0;
  let best = 0;
  let threshold = 128;
  for (let i = 0; i < 256; i++) {
    weightBackground += histogram[i];
    if (weightBackground == 0) continue;
    const weightForeground = total - weightBackground;
    if (weightForeground == 0) break;
    sumBackground += i * histogram[i];
    const meanBackground = sumBackground / weightBackground;
    const meanForeground = (sum - sumBackground) / weightForeground;
    const between =
      weightBackground * weightForeground * (meanBackground - meanForeground) ** 2;
    if (between > best) {
      best = between;
      threshold = i;
    }
  }
  return { threshold, separation: best / (total * total) };
};

// Returns the corner in window pixel coordinates, or undefined when the
// window does not show a clear paper / background edge.
export const snapPaperCornerInWindow = (
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  // Unit vector from the middle of the sheet towards the corner.
  outward: Vector
): Vector | undefined => {
  const whiteness = new Uint8Array(width * height);
  for (let i = 0, p = 0; i < whiteness.length; i++, p += 4) {
    whiteness[i] = Math.min(rgba[p], rgba[p + 1], rgba[p + 2]);
  }
  const { threshold, separation } = otsuThreshold(whiteness);
  // Too little contrast: no edge here.
  if (separation < 40) return undefined;

  const bright = new Uint8Array(width * height);
  for (let i = 0; i < bright.length; i++) bright[i] = whiteness[i] > threshold ? 1 : 0;

  // Seed inside the paper: walk from the window centre towards the middle
  // of the sheet until a bright pixel is found.
  const cx = width / 2;
  const cy = height / 2;
  let seed = -1;
  for (let r = 0; r < Math.min(width, height) / 2; r++) {
    const x = Math.round(cx - outward.x * r);
    const y = Math.round(cy - outward.y * r);
    if (x < 0 || y < 0 || x >= width || y >= height) break;
    if (bright[y * width + x]) {
      seed = y * width + x;
      break;
    }
  }
  if (seed < 0) return undefined;

  // Flood fill the paper region from the seed.
  const region = new Uint8Array(width * height);
  const stack = [seed];
  region[seed] = 1;
  let best = seed;
  let bestScore = -Infinity;
  while (stack.length > 0) {
    const index = stack.pop()!;
    const x = index % width;
    const y = (index - x) / width;
    const score = x * outward.x + y * outward.y;
    if (score > bestScore) {
      bestScore = score;
      best = index;
    }
    const neighbours = [
      x > 0 ? index - 1 : -1,
      x < width - 1 ? index + 1 : -1,
      y > 0 ? index - width : -1,
      y < height - 1 ? index + width : -1,
    ];
    for (const next of neighbours) {
      if (next >= 0 && bright[next] && !region[next]) {
        region[next] = 1;
        stack.push(next);
      }
    }
  }
  const x = best % width;
  const y = (best - x) / width;
  // The corner must lie inside the window, not on its border (that means
  // the paper runs on past the window: the click was not near a corner).
  if (x <= 1 || y <= 1 || x >= width - 2 || y >= height - 2) return undefined;
  return { x: x + 0.5, y: y + 0.5 };
};
