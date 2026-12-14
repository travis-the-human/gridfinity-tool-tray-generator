import { describe, expect, test } from "vitest";
import { dpiOfBytes } from "./ImageDpi";

const pngWithPhys = (pixelsPerMeter: number, unit = 1) => {
  const bytes = new Uint8Array(8 + 25 + 21 + 12);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  const view = new DataView(bytes.buffer);
  // IHDR
  view.setUint32(8, 13);
  bytes.set([73, 72, 68, 82], 12);
  // pHYs
  let o = 8 + 25;
  view.setUint32(o, 9);
  bytes.set([112, 72, 89, 115], o + 4);
  view.setUint32(o + 8, pixelsPerMeter);
  view.setUint32(o + 12, pixelsPerMeter);
  bytes[o + 16] = unit;
  o += 21;
  view.setUint32(o, 0);
  bytes.set([73, 69, 78, 68], o + 4);
  return bytes.buffer;
};

const jfif = (units: number, density: number) => {
  const bytes = new Uint8Array(2 + 18 + 2);
  bytes.set([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 1, 1, units]);
  new DataView(bytes.buffer).setUint16(14, density);
  new DataView(bytes.buffer).setUint16(16, density);
  bytes.set([0xff, 0xd9], 20);
  return bytes.buffer;
};

describe("ImageDpi", () => {
  test("reads PNG pHYs in pixels per metre", () => {
    expect(dpiOfBytes(pngWithPhys(11811))).toBeCloseTo(300, 0);
  });
  test("ignores PNG aspect-only pHYs", () => {
    expect(dpiOfBytes(pngWithPhys(1, 0))).toBeUndefined();
  });
  test("reads JFIF density in dpi and dpcm", () => {
    expect(dpiOfBytes(jfif(1, 600))).toBe(600);
    expect(dpiOfBytes(jfif(2, 118))).toBeCloseTo(299.7, 1);
    expect(dpiOfBytes(jfif(0, 1))).toBeUndefined();
  });
  test("rejects other files", () => {
    expect(dpiOfBytes(new Uint8Array(20).buffer)).toBeUndefined();
  });
});
