# Large calibration + printer-bed splitting (fork of outline-app)

This is a modified copy of [georgslazdans/outline-app](https://github.com/georgslazdans/outline-app)
(AGPL-3.0). It adds:

1. **Calibration larger than A4/Letter**
   - **Reference points mode** (Details screen → *Reference* → *Grid / reference points*): click the
     4 corners of any rectangle of known size around the part, such as cutting-mat grid
     intersections, a printed grid, or the inner corners of a printed frame. Enter the size as
     *grid pitch × squares* or directly in mm. A magnifier helps place each click, markers can be
     dragged, and the processing step snaps each click to the true intersection with sub-pixel
     accuracy (toggle: *Find Paper → Snap Points To Corners*).
   - **Remove Grid Lines** (Calibration → *Find Object*): morphological filter that erases thin
     grid lines (dark, light or both, width in mm) before the object is traced, so parts can be
     photographed directly on a cutting mat.
   - **Calibration Sheet page** (navbar → *Calibration Sheet*): generates a PDF with a black frame
     whose inner edge is exactly the reference size. It is either tiled across A4 / US Letter /
     A3 / Tabloid pages (with trim lines, registration marks, labels and a 100 mm / 4 in scale
     check) or printed as one large page for a plotter or print shop. An optional grid can be
     printed inside the frame.
   - Extra paper presets for the classic auto-detect mode: A2, A1, Tabloid, ANSI C. Any custom
     size was already supported.
2. **Splitting bins for small printers** (Editor → select the Gridfinity box → *Split*): a new
   *Printer bed* panel under the split grid. Enter bed X/Y and edge margin, then press
   **Auto split for bed**. It picks the fewest grid-aligned pieces that fit, rotating pieces 90°
   if that helps, and balances piece sizes. Manual cuts can still be edited on the grid. The
   piece list shows every piece's size and flags any that are still too large. *Download STL* /
   *Download STEP* produce one file per piece in a zip, as before. The bed size is remembered in
   the browser.

## Run it locally

Requirements: **Node.js 20 or 22 LTS** (includes npm) and **git**. Any OS works.

```bash
# from the folder you unzipped (or cloned)
cd outline-app
npm install          # also copies the OpenCascade WASM into public/ (postinstall); don't use --ignore-scripts
npm run dev          # development server with hot reload
```

Open <http://localhost:3000> in Chrome, Edge or Firefox.

### Production / self-hosting

```bash
npm run build        # static site in ./out
npx serve out        # or copy ./out to any static web host (nginx, Caddy, GitHub Pages, ...)
```

The build is a fully static PWA. All image processing and CAD runs in the browser, so no server
code is needed.

### Tests

```bash
npx vitest run lib   # unit tests (includes the new BedSplit, ManualCorners and CalibrationSheet tests)
npx tsc --noEmit     # type check
npm run ui-test      # Playwright end-to-end (needs `npx playwright install chromium` and port 3000 free)
```

## Workflows

### Part on a cutting mat / grid background

1. Photograph the part on the mat from directly above, filling the frame. Avoid strong glare.
2. Upload it. On *Details* choose **Grid / reference points**.
3. Click 4 grid intersections forming a rectangle around the part. Enter the grid pitch and how
   many squares the rectangle spans across and down. *Across* means the left-right direction as
   seen in the photo.
4. On *Calibration → Find Object* turn on **Remove Grid Lines**. Set the line colour (e.g.
   *Light lines* for a green mat with white lines) and a line width slightly above the real width
   (1 mm suits most mats).
5. Pick the threshold that separates part from mat. For a light part on a dark mat use
   *Binary* with a threshold between the two brightnesses. For a dark part on a light grid the
   default *Adaptive* usually works.

### Large printed calibration sheet

1. Open **Calibration Sheet**. Enter the reference size you need, choose the paper, and download
   the PDF.
2. Print at **100% / Actual size** and check the 100 mm bar on page 1.
3. Trim each sheet along its dashed line (labels say *trim left* / *trim top*). Overlap the sheets
   so the cross-hairs and the frame line up, then tape them on the back.
4. Photograph the part inside the frame. On *Details* choose **Grid / reference points**, click
   the 4 inner frame corners and enter the reference size printed on the sheet.

## Measured accuracy (synthetic test)

A photo of a 120 × 40 mm bar with a 15 mm hole on a 10 mm-grid mat, shot at an angle, with clicks
deliberately up to ~20 px off, produced an outline of 119.6 × 40.1 mm and a 14.8–14.9 mm hole. The
classic paper-sheet workflow produces byte-identical output to upstream on the project's own test
image.

## Known limitations

- A grid line running exactly along an edge of the part merges into the outline (a few tenths
  of a mm). Lines crossing the edge are removed. Part features thinner than the *Grid Line
  Width* are erased along with the lines.
- Reference points must enclose the part. The photo is cropped to that rectangle.
- Splits are grid-aligned (whole 42 mm cells) with straight guillotine cuts. No dovetails or
  pins are added. The baseplate keeps the pieces aligned, and they can be glued.
- The fit check uses nominal grid size (cells × 42 mm), which is slightly conservative.

## Files changed

New: `lib/calibration/CalibrationSheet.ts`, `lib/opencv/processor/ManualCorners.ts`,
`lib/opencv/processor/steps/RemoveGridLines.ts`, `lib/replicad/model/item/gridfinity/BedSplit.ts`
(+ tests), `components/details/ReferencePointPicker.tsx`,
`components/calibration-sheet/CalibrationSheetGenerator.tsx`, `app/calibration-sheet/page.tsx`,
`components/editor/mode/edit/params/gridfinity/PrinterBedSplit.tsx`.

Modified: Details form, Find Paper / Find Object settings, paper-outline step, step list,
paper sizes, split panel, navbar, dictionaries (en, lv), changelog.
