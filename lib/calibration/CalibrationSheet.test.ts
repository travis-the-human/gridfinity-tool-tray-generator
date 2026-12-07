import { describe, expect, test } from "vitest";
import {
  QUIET_ZONE,
  SINGLE_SHEET,
  calibrationSheetLayout,
  calibrationSheetPdf,
  defaultCalibrationSheetOptions,
  validateOptions,
} from "./CalibrationSheet";

const options = (overrides = {}) => ({
  ...defaultCalibrationSheetOptions(),
  ...overrides,
});

describe("calibrationSheetLayout", () => {
  test("interior sits inside frame and quiet zone", () => {
    const layout = calibrationSheetLayout(options());
    const border = 6 + QUIET_ZONE;
    expect(layout.interior).toEqual({ x: border, y: border, width: 400, height: 300 });
    expect(layout.totalWidth).toBe(400 + 2 * border);
  });

  test("tiles cover the whole poster with the requested overlap", () => {
    const o = options({ interiorWidth: 600, interiorHeight: 450 });
    const layout = calibrationSheetLayout(o);
    const lastColumn = layout.tiles.filter((it) => it.row == 0).pop()!;
    const lastRow = layout.tiles.filter((it) => it.column == 0).pop()!;
    expect(lastColumn.x + lastColumn.width).toBeGreaterThanOrEqual(layout.totalWidth);
    expect(lastRow.y + lastRow.height).toBeGreaterThanOrEqual(layout.totalHeight);
    expect(layout.stepX).toBeCloseTo(layout.usableWidth - o.overlap);
  });

  test("picks the page orientation needing fewer sheets", () => {
    // 490 x 180 mm overall: 2 landscape A4 sheets vs 3 portrait
    const layout = calibrationSheetLayout(
      options({ interiorWidth: 450, interiorHeight: 140 })
    );
    expect(layout.pageWidth).toBe(297);
    expect(layout.tiles).toHaveLength(2);
  });

  test("small reference fits on one page", () => {
    const layout = calibrationSheetLayout(
      options({ interiorWidth: 150, interiorHeight: 200 })
    );
    expect(layout.single).toBe(true);
  });

  test("single sheet mode makes one page of the full poster size", () => {
    const layout = calibrationSheetLayout(
      options({ pageSize: SINGLE_SHEET, interiorWidth: 800, interiorHeight: 600 })
    );
    expect(layout.tiles).toHaveLength(1);
    expect(layout.pageWidth).toBe(layout.totalWidth);
  });
});

describe("validateOptions", () => {
  test("defaults are valid", () => {
    expect(validateOptions(options())).toEqual([]);
  });
  test("rejects nonsense", () => {
    expect(validateOptions(options({ interiorWidth: 0, gridPitch: 1 })).length).toBe(2);
  });
});

describe("calibrationSheetPdf", () => {
  test("writes a PDF with one info page plus one page per tile", () => {
    const o = options({ interiorWidth: 600, interiorHeight: 450, gridPitch: 10 });
    const pdf = new TextDecoder().decode(calibrationSheetPdf(o));
    const layout = calibrationSheetLayout(o);
    expect(pdf.startsWith("%PDF-1.4")).toBe(true);
    expect(pdf).toContain(`/Count ${layout.tiles.length + 1}`);
    const xref = Number(pdf.match(/startxref\n(\d+)/)![1]);
    expect(pdf.slice(xref, xref + 4)).toBe("xref");
  });
});
