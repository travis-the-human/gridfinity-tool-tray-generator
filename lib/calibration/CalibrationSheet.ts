export type SheetPageSize = {
  name: string;
  width: number;
  height: number;
};

export const SHEET_PAGE_SIZES: { [key: string]: SheetPageSize } = {
  a4: { name: "A4", width: 210, height: 297 },
  "us-letter": { name: "US Letter", width: 215.9, height: 279.4 },
  a3: { name: "A3", width: 297, height: 420 },
  "us-tabloid": { name: "Tabloid", width: 279.4, height: 431.8 },
};

export const SINGLE_SHEET = "single";

export type CalibrationSheetOptions = {
  interiorWidth: number;
  interiorHeight: number;
  pageSize: string;
  printerMargin: number;
  overlap: number;
  frameWidth: number;
  gridPitch: number;
};

export const defaultCalibrationSheetOptions = (): CalibrationSheetOptions => ({
  interiorWidth: 400,
  interiorHeight: 300,
  pageSize: "a4",
  printerMargin: 8,
  overlap: 20,
  frameWidth: 6,
  gridPitch: 0,
});

// White space outside the frame, so the frame edge contrasts with the
// sheet and the table, and the tile labels have somewhere to go.
export const QUIET_ZONE = 14;

export type Tile = {
  row: number;
  column: number;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type SheetLayout = {
  totalWidth: number;
  totalHeight: number;
  pageWidth: number;
  pageHeight: number;
  usableWidth: number;
  usableHeight: number;
  stepX: number;
  stepY: number;
  rows: number;
  columns: number;
  tiles: Tile[];
  frame: { x: number; y: number; width: number; height: number };
  interior: { x: number; y: number; width: number; height: number };
  single: boolean;
};

const tileCount = (total: number, usable: number, overlap: number) => {
  if (total <= usable) return 1;
  return Math.ceil((total - overlap) / (usable - overlap));
};

const layoutFor = (
  options: CalibrationSheetOptions,
  pageWidth: number,
  pageHeight: number
): SheetLayout => {
  const border = options.frameWidth + QUIET_ZONE;
  const totalWidth = options.interiorWidth + 2 * border;
  const totalHeight = options.interiorHeight + 2 * border;
  const usableWidth = pageWidth - 2 * options.printerMargin;
  const usableHeight = pageHeight - 2 * options.printerMargin;
  const columns = tileCount(totalWidth, usableWidth, options.overlap);
  const rows = tileCount(totalHeight, usableHeight, options.overlap);
  const stepX = usableWidth - options.overlap;
  const stepY = usableHeight - options.overlap;
  const tiles: Tile[] = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      tiles.push({
        row,
        column,
        x: column * stepX,
        y: row * stepY,
        width: usableWidth,
        height: usableHeight,
      });
    }
  }
  return {
    totalWidth,
    totalHeight,
    pageWidth,
    pageHeight,
    usableWidth,
    usableHeight,
    stepX,
    stepY,
    rows,
    columns,
    tiles,
    frame: {
      x: QUIET_ZONE,
      y: QUIET_ZONE,
      width: options.interiorWidth + 2 * options.frameWidth,
      height: options.interiorHeight + 2 * options.frameWidth,
    },
    interior: {
      x: border,
      y: border,
      width: options.interiorWidth,
      height: options.interiorHeight,
    },
    single: rows * columns == 1,
  };
};

export const validateOptions = (options: CalibrationSheetOptions): string[] => {
  const errors: string[] = [];
  if (!(options.interiorWidth > 0) || !(options.interiorHeight > 0)) {
    errors.push("Reference width and height must be positive.");
  }
  if (options.pageSize != SINGLE_SHEET) {
    const page = SHEET_PAGE_SIZES[options.pageSize];
    if (!page) {
      errors.push("Unknown page size.");
    } else {
      const usable =
        Math.min(page.width, page.height) - 2 * options.printerMargin;
      if (usable <= 2 * options.overlap) {
        errors.push("Overlap and printer margin are too large for the page.");
      }
    }
  }
  if (options.overlap < 6) {
    errors.push("Overlap must be at least 6 mm to fit the alignment marks.");
  }
  if (options.frameWidth < 1) {
    errors.push("Frame width must be at least 1 mm.");
  }
  if (options.gridPitch != 0 && options.gridPitch < 2) {
    errors.push("Grid pitch must be 0 (no grid) or at least 2 mm.");
  }
  return errors;
};

export const calibrationSheetLayout = (
  options: CalibrationSheetOptions
): SheetLayout => {
  if (options.pageSize == SINGLE_SHEET) {
    const border = options.frameWidth + QUIET_ZONE;
    return layoutFor(
      { ...options, printerMargin: 0 },
      options.interiorWidth + 2 * border,
      options.interiorHeight + 2 * border
    );
  }
  const page = SHEET_PAGE_SIZES[options.pageSize];
  const portrait = layoutFor(options, page.width, page.height);
  const landscape = layoutFor(options, page.height, page.width);
  return landscape.tiles.length < portrait.tiles.length ? landscape : portrait;
};

const MM_TO_PT = 72 / 25.4;
const n = (value: number) => {
  const fixed = value.toFixed(3);
  return fixed.replace(/\.?0+$/, "") || "0";
};

const escapeText = (text: string) =>
  text.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");

class ContentBuilder {
  private ops: string[] = [];

  push(op: string) {
    this.ops.push(op);
    return this;
  }

  rect(x: number, y: number, w: number, h: number) {
    return this.push(`${n(x)} ${n(y)} ${n(w)} ${n(h)} re`);
  }

  line(x1: number, y1: number, x2: number, y2: number) {
    return this.push(`${n(x1)} ${n(y1)} m ${n(x2)} ${n(y2)} l S`);
  }

  circle(cx: number, cy: number, r: number) {
    const k = 0.5523 * r;
    return this.push(
      [
        `${n(cx + r)} ${n(cy)} m`,
        `${n(cx + r)} ${n(cy + k)} ${n(cx + k)} ${n(cy + r)} ${n(cx)} ${n(cy + r)} c`,
        `${n(cx - k)} ${n(cy + r)} ${n(cx - r)} ${n(cy + k)} ${n(cx - r)} ${n(cy)} c`,
        `${n(cx - r)} ${n(cy - k)} ${n(cx - k)} ${n(cy - r)} ${n(cx)} ${n(cy - r)} c`,
        `${n(cx + k)} ${n(cy - r)} ${n(cx + r)} ${n(cy - k)} ${n(cx + r)} ${n(cy)} c S`,
      ].join(" ")
    );
  }

  // Coordinates are in mm with y pointing down; text is un-mirrored here.
  text(x: number, y: number, size: number, text: string) {
    const matrix = `${n(size)} 0 0 ${n(-size)} ${n(x)} ${n(y)}`;
    return this.push(`BT /F1 1 Tf ${matrix} Tm (${escapeText(text)}) Tj ET`);
  }

  build() {
    return this.ops.join("\n");
  }
}

// Places the page so that poster coordinates (mm, y down) starting at
// (originX, originY) appear at the printable area's top-left corner.
const pageTransform = (
  pageHeight: number,
  margin: number,
  originX: number,
  originY: number
) =>
  `${n(MM_TO_PT)} 0 0 ${n(-MM_TO_PT)} ${n((margin - originX) * MM_TO_PT)} ${n(
    (pageHeight - margin + originY) * MM_TO_PT
  )} cm`;

const drawGrid = (
  content: ContentBuilder,
  options: CalibrationSheetOptions,
  layout: SheetLayout
) => {
  if (!options.gridPitch) return;
  const { x, y, width, height } = layout.interior;
  content.push("q 0.6 G 0.25 w");
  for (let gx = options.gridPitch; gx < width - 1e-6; gx += options.gridPitch) {
    content.line(x + gx, y, x + gx, y + height);
  }
  for (let gy = options.gridPitch; gy < height - 1e-6; gy += options.gridPitch) {
    content.line(x, y + gy, x + width, y + gy);
  }
  content.push("Q");
};

const drawFrame = (content: ContentBuilder, layout: SheetLayout) => {
  const { frame, interior } = layout;
  content
    .push("q 0 g")
    .rect(frame.x, frame.y, frame.width, frame.height)
    .rect(interior.x, interior.y, interior.width, interior.height)
    .push("f* Q");
};

const registrationMark = (content: ContentBuilder, x: number, y: number) => {
  const size = 4;
  content
    .push("q 0 G 0.25 w")
    .line(x - size, y, x + size, y)
    .line(x, y - size, x, y + size)
    .circle(x, y, size * 0.6)
    .push("Q");
};

const cutLineX = (layout: SheetLayout, column: number, overlap: number) =>
  column * layout.stepX + overlap / 2;
const cutLineY = (layout: SheetLayout, row: number, overlap: number) =>
  row * layout.stepY + overlap / 2;

const drawSeams = (
  content: ContentBuilder,
  options: CalibrationSheetOptions,
  layout: SheetLayout,
  tile: Tile
) => {
  const { overlap } = options;
  const markOffset = QUIET_ZONE / 2;
  for (let column = 1; column < layout.columns; column++) {
    const x = cutLineX(layout, column, overlap);
    registrationMark(content, x, markOffset);
    registrationMark(content, x, layout.totalHeight - markOffset);
  }
  for (let row = 1; row < layout.rows; row++) {
    const y = cutLineY(layout, row, overlap);
    registrationMark(content, markOffset, y);
    registrationMark(content, layout.totalWidth - markOffset, y);
  }

  // Only the sheet that gets trimmed carries its cut line, so no stray
  // line is left inside the reference area after assembly.
  content.push("q 0 G 0.2 w [2 1.5] 0 d");
  if (tile.column > 0) {
    const x = cutLineX(layout, tile.column, overlap);
    content.line(x, tile.y, x, tile.y + tile.height);
  }
  if (tile.row > 0) {
    const y = cutLineY(layout, tile.row, overlap);
    content.line(tile.x, y, tile.x + tile.width, y);
  }
  content.push("Q");
};

const drawTileLabel = (
  content: ContentBuilder,
  options: CalibrationSheetOptions,
  layout: SheetLayout,
  tile: Tile
) => {
  const label =
    `Row ${tile.row + 1} / Col ${tile.column + 1}  (${layout.rows}x${layout.columns})` +
    `  ref ${n(options.interiorWidth)} x ${n(options.interiorHeight)} mm` +
    (tile.column > 0 ? "  - trim left" : "") +
    (tile.row > 0 ? "  - trim top" : "");
  const x =
    tile.column > 0
      ? cutLineX(layout, tile.column, options.overlap) + 3
      : tile.x + 3;
  // Top strip is either the quiet zone (first row) or the part trimmed off.
  const stripHeight = tile.row > 0 ? options.overlap / 2 : QUIET_ZONE;
  const y = tile.y + Math.min(stripHeight - 1.5, 5.5);
  content.push("q 0.35 g").text(x, y, 2.6, label).push("Q");
};

const tileContent = (
  options: CalibrationSheetOptions,
  layout: SheetLayout,
  tile: Tile,
  margin: number
) => {
  const content = new ContentBuilder();
  content.push("q").push(pageTransform(layout.pageHeight, margin, tile.x, tile.y));
  content.rect(tile.x, tile.y, tile.width, tile.height).push("W n");
  drawGrid(content, options, layout);
  drawFrame(content, layout);
  if (!layout.single) {
    drawSeams(content, options, layout, tile);
    drawTileLabel(content, options, layout, tile);
  } else {
    content
      .push("q 0.35 g")
      .text(
        layout.interior.x,
        QUIET_ZONE / 2 + 1,
        2.6,
        `Reference area (inside the black frame): ${n(options.interiorWidth)} x ${n(
          options.interiorHeight
        )} mm`
      )
      .push("Q");
  }
  content.push("Q");
  return content.build();
};

const infoContent = (
  options: CalibrationSheetOptions,
  layout: SheetLayout,
  pageWidth: number,
  pageHeight: number
) => {
  const margin = 15;
  const content = new ContentBuilder();
  content.push("q").push(pageTransform(pageHeight, 0, 0, 0));
  let y = margin + 8;
  const line = (text: string, size = 4, gap = 6.5) => {
    content.text(margin, y, size, text);
    y += gap;
  };
  line("Large calibration sheet", 7, 11);
  line(
    `Reference area (inner edge of the black frame): ${n(options.interiorWidth)} x ${n(
      options.interiorHeight
    )} mm`
  );
  if (options.gridPitch) {
    line(`Grid pitch inside the frame: ${n(options.gridPitch)} mm`);
  }
  if (layout.single) {
    line("Prints on a single sheet.");
  } else {
    line(
      `Pages: ${layout.rows} row(s) x ${layout.columns} column(s) = ${layout.tiles.length} sheets of ${n(
        layout.pageWidth
      )} x ${n(layout.pageHeight)} mm`
    );
  }
  y += 3;
  line("1. Print at 100% / Actual size (no 'fit to page'). Check the bars below.", 3.6);
  if (!layout.single) {
    line("2. Trim each sheet along its dashed line (left and/or top edge as labelled).", 3.6);
    line("3. Lay sheets in order, overlapping so the cross-hair marks and frame line up.", 3.6);
    line("4. Tape on the back. Keep the assembled sheet flat.", 3.6);
  }
  line(
    `${layout.single ? 2 : 5}. In the app, choose "Reference points", click the 4 inner frame corners,`,
    3.6
  );
  line(
    `    and enter ${n(options.interiorWidth)} x ${n(options.interiorHeight)} mm as the reference size.`,
    3.6
  );

  y += 6;
  content.push("q 0 g");
  content.rect(margin, y, 100, 3).push("f");
  content.push("Q");
  content.text(margin + 103, y + 3, 3.2, "100 mm");
  y += 10;
  content.push("q 0 g");
  content.rect(margin, y, 101.6, 3).push("f");
  content.push("Q");
  content.text(margin + 104.6, y + 3, 3.2, "4 in");
  y += 12;

  if (!layout.single) {
    const diagramWidth = Math.min(pageWidth - 2 * margin, 120);
    const scale = Math.min(
      diagramWidth / layout.totalWidth,
      (pageHeight - y - margin) / layout.totalHeight
    );
    content.push("q 0.5 G 0.3 w");
    layout.tiles.forEach((tile) => {
      content.rect(
        margin + tile.x * scale,
        y + tile.y * scale,
        Math.min(tile.width, layout.totalWidth - tile.x) * scale,
        Math.min(tile.height, layout.totalHeight - tile.y) * scale
      ).push("S");
      content.text(
        margin + tile.x * scale + 2,
        y + tile.y * scale + 5,
        3,
        `${tile.row + 1}/${tile.column + 1}`
      );
    });
    content.push("Q q 0 G 1 w");
    content
      .rect(
        margin + layout.interior.x * scale,
        y + layout.interior.y * scale,
        layout.interior.width * scale,
        layout.interior.height * scale
      )
      .push("S Q");
  }
  content.push("Q");
  return content.build();
};

type PdfPage = { width: number; height: number; content: string };

const writePdf = (pages: PdfPage[]): Uint8Array => {
  const objects: string[] = [];
  const add = (body: string) => {
    objects.push(body);
    return objects.length;
  };
  const catalogId = add("");
  const pagesId = add("");
  const fontId = add(
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"
  );
  const pageIds = pages.map((page) => {
    const stream = page.content;
    const contentId = add(
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`
    );
    return add(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${n(
        page.width * MM_TO_PT
      )} ${n(page.height * MM_TO_PT)}] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${contentId} 0 R >>`
    );
  });
  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds
    .map((id) => `${id} 0 R`)
    .join(" ")}] /Count ${pageIds.length} >>`;

  let output = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, index) => {
    offsets.push(output.length);
    output += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefOffset = output.length;
  output += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((offset) => {
    output += `${offset.toString().padStart(10, "0")} 00000 n \n`;
  });
  output += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  // Content is plain ASCII, so string length equals byte length.
  const bytes = new Uint8Array(output.length);
  for (let i = 0; i < output.length; i++) {
    bytes[i] = output.charCodeAt(i) & 0xff;
  }
  return bytes;
};

export const calibrationSheetPdf = (
  options: CalibrationSheetOptions
): Uint8Array => {
  const layout = calibrationSheetLayout(options);
  const margin = options.pageSize == SINGLE_SHEET ? 0 : options.printerMargin;
  const infoPage =
    options.pageSize == SINGLE_SHEET ? SHEET_PAGE_SIZES.a4 : SHEET_PAGE_SIZES[options.pageSize];
  const pages: PdfPage[] = [
    {
      width: infoPage.width,
      height: infoPage.height,
      content: infoContent(options, layout, infoPage.width, infoPage.height),
    },
    ...layout.tiles.map((tile) => ({
      width: layout.pageWidth,
      height: layout.pageHeight,
      content: tileContent(options, layout, tile, margin),
    })),
  ];
  return writePdf(pages);
};

export const calibrationSheetFileName = (options: CalibrationSheetOptions) =>
  `calibration-${n(options.interiorWidth)}x${n(options.interiorHeight)}mm-${options.pageSize}.pdf`;
