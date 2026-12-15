import { describe, expect, test } from "vitest";
import { orientedReferenceSize } from "./CornerOrder";

const image = { width: 1111, height: 833 };
// The first test photo: a Letter sheet lying landscape.
const landscapeSheet = [
  { x: 240 / 1111, y: 125 / 833 },
  { x: 858 / 1111, y: 150 / 833 },
  { x: 872 / 1111, y: 620 / 833 },
  { x: 226 / 1111, y: 632 / 833 },
];

describe("orientedReferenceSize", () => {
  test("a portrait size is turned to match a landscape sheet", () => {
    const size = orientedReferenceSize(landscapeSheet, image, 215.9, 279.4);
    expect(size).toEqual({ width: 279.4, height: 215.9, landscape: true, swapped: true });
  });
  test("a matching size is kept", () => {
    expect(orientedReferenceSize(landscapeSheet, image, 279.4, 215.9).swapped).toBe(false);
  });
  test("nearly square references are left alone", () => {
    const square = [{ x: 0.1, y: 0.1 }, { x: 0.5, y: 0.1 }, { x: 0.5, y: 0.52 }, { x: 0.1, y: 0.52 }];
    expect(orientedReferenceSize(square, { width: 1000, height: 1000 }, 100, 98).swapped).toBe(false);
  });
});
