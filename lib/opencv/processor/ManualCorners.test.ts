import { describe, expect, test, vi } from "vitest";

vi.mock("@techstark/opencv-js", () => ({}));

import { refineCornersIn, toImagePixels } from "./ManualCorners";

const blurred = (width: number, height: number, draw: (x: number, y: number) => number) => {
  const raw = new Float32Array(width * height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) raw[y * width + x] = draw(x, y);
  const data = new Uint8Array(width * height);
  for (let y = 1; y < height - 1; y++)
    for (let x = 1; x < width - 1; x++) {
      let sum = 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) sum += raw[(y + dy) * width + x + dx];
      data[y * width + x] = Math.round(sum / 9);
    }
  return { data, width, height };
};

describe("refineCornersIn", () => {
  test("snaps to the centre of a grid line crossing", () => {
    // light 4px lines crossing at (100.5, 80.5) on a dark background
    const image = blurred(3000, 2000, (x, y) =>
      Math.abs(x - 100.5) < 2 || Math.abs(y - 80.5) < 2 ? 220 : 40
    );
    const [refined] = refineCornersIn(image, [{ x: 104, y: 77 }]);
    expect(refined.x).toBeCloseTo(100.5, 0);
    expect(refined.y).toBeCloseTo(80.5, 0);
  });

  test("snaps to the inner corner of a frame", () => {
    // white interior starting at (300, 200) inside a black frame
    const image = blurred(3000, 2000, (x, y) => (x >= 300 && y >= 200 ? 230 : 10));
    const [refined] = refineCornersIn(image, [{ x: 296, y: 205 }]);
    expect(Math.abs(refined.x - 299.5)).toBeLessThan(0.75);
    expect(Math.abs(refined.y - 199.5)).toBeLessThan(0.75);
  });

  test("keeps the click when there is no corner nearby", () => {
    const image = blurred(500, 500, () => 128);
    expect(refineCornersIn(image, [{ x: 250, y: 250 }])).toEqual([{ x: 250, y: 250 }]);
  });
});

test("toImagePixels scales normalized points", () => {
  expect(toImagePixels([{ x: 0.5, y: 0.25 }], 200, 100)).toEqual([{ x: 100, y: 25 }]);
});

import { orderReferenceCorners } from "./ManualCorners";

describe("orderReferenceCorners", () => {
  const square = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 100, y: 60 },
    { x: 0, y: 60 },
  ];
  test("orders any click order as TL, TR, BR, BL", () => {
    const shuffled = [square[2], square[0], square[3], square[1]];
    expect(orderReferenceCorners(shuffled)).toEqual(square);
  });
  test("keeps the most horizontal edge first when rotated 40 degrees", () => {
    const a = (40 * Math.PI) / 180;
    const rotated = square.map((p) => ({
      x: p.x * Math.cos(a) - p.y * Math.sin(a),
      y: p.x * Math.sin(a) + p.y * Math.cos(a),
    }));
    const ordered = orderReferenceCorners([rotated[3], rotated[1], rotated[0], rotated[2]]);
    const edge = { x: ordered[1].x - ordered[0].x, y: ordered[1].y - ordered[0].y };
    expect(Math.hypot(edge.x, edge.y)).toBeCloseTo(100);
    expect(edge.x).toBeGreaterThan(0);
  });
});
