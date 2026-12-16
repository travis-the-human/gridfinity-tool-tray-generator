# Large calibration + printer-bed splitting (fork of outline-app)

This is a modified copy of [georgslazdans/outline-app](https://github.com/georgslazdans/outline-app)
(AGPL-3.0). It adds:

1. **Calibration larger than A4/Letter**
   - **Automatic grid detection** (Details screen → *Reference* → *Grid / reference points*):
     as soon as the mode is chosen, the photo is searched for a grid of crossing lines. It works
     with light or dark lines, any rotation, strong perspective, thick major lines, printed
     numbers, 45° guide lines, and part of the grid hidden under the part. You enter only the
     grid **pitch**. The app fills in the 4 corners of the largest fully visible grid rectangle,
     the number of squares across and down, and the reference size. Detected crossings appear as
     blue dots so you can check them, and a status line reports the fit error in mm. *Detect grid*
     re-runs it.
   - **Manual fallback, same mode:** drag any corner, or *Clear* and click 4 corners of any
     rectangle of known size (grid intersections, or the inner corners of a printed frame). Enter
     the size as *grid pitch × squares* or directly in mm. A magnifier helps place each click,
     and the processing step snaps each click to the true intersection with sub-pixel accuracy
     (toggle: *Find Paper → Snap Points To Corners*).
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

3. **Canvas (now Drawer) → Organizer → Cutout editor** (Models → open or *Create model*):
   - **Canvas** (top of the tree, one per model) is the drawer or toolbox: number of grid cells X/Y,
     grid size (42 mm standard) and usable depth. The editor shows it as a floor with grid cells
     and the walls up to the depth, and fits the camera to it.
   - **Organizers** (bins) sit on the canvas. *Add → Organizer* drops a new bin in the first free
     spot. Each organizer has a cell position, size in cells, height (the label shows the maximum
     that fits the canvas depth), lip, magnets and so on. Grid size is inherited from the canvas.
     The properties warn when organizers overlap, stick out of the canvas or are too tall.
   - **Cutouts** live inside an organizer (*Add → Cutout* picks a traced outline). Each has
     depth, **clearance** (offset around the outline), **lead-in chamfer** (45° around the top
     edge) and an optional **finger notch** (diameter, depth, X/Y offset from the outline centre).
     Holes in an outline stay as islands. Cutouts from older models have no options until
     *Cutout options* is ticked, so their geometry stays exactly as before.
   - **Split lines are picked in the 3D view.** Select an organizer, click *Split*, then click the
     grid lines floating above that bin. Hovering previews the cut, and clicking adds or removes
     it. *Auto split for bed* still fills them in from the printer bed size.
   - *Render* shows the finished parts in place. *Download STL / STEP* gives one file per
     organizer, or per split piece.
   - Older single-bin models open as a canvas holding one organizer with the old items inside,
     and produce the same geometry.
4. **Desktop layout:** item tree on the left, the 3D view taking all remaining space, actions as a
   horizontal bar under it, and the selected item's properties below that in columns. Buttons,
   icons, fields and labels are smaller across the app, and the editor and calibration screens use
   the full window width.
5. **Hand-traced outlines and scans** (Details → *What the image shows* → *A hand-traced marker
   line around the part*; Calibration → *Traced Line*): the tool edge is the inside edge of the
   marker line; holes are the outside edge of lines traced inside them. The marker colour is found
   automatically (or set by hand); a black marker is also supported. New reference *Flatbed scan*
   measures the whole image from its DPI (read from PNG/JPEG when stored). Corner picking gained a
   drag-speed setting (1× to 0.1×, Shift for 4× finer), a selected corner with arrow-button and
   keyboard nudges (0.25 / 1 / 5 px, Shift = 10×) and a loupe with 3 / 6 / 12× zoom beside the
   image. Also fixes SVG/DXF export moving holes to the middle of the outline (upstream bug).

6. **Projects, canvases and baseplates** (fork 2026.12.13.2): *Models* are now *Projects*. A
   project holds several canvases (one per drawer), switched from the list at the top left; a new
   project first asks for the canvas dimensions. Organizers are dragged around the canvas (snapping
   to cells) or moved with the arrow buttons / arrow keys. The action bar shows only the actions
   for the selected item. A canvas can have one **baseplate**, split to fit the printer bed, into
   pieces of at most X × Y cells, or along grid lines clicked in the view, optionally filling the
   drawer margin. The plate is built face by face (no boolean operations), so a 20 × 24 cell plate
   in 30 pieces renders in about 4 s. Its pocket follows the standard Gridfinity profile with the
   top stopped 0.2 mm short, giving 0.4 mm flat ridges instead of knife edges.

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
   Make sure grid is visible all around the part.
2. Upload it. On *Details* choose **Grid / reference points**. Detection runs automatically
   (about 1 s after the first run).
3. Enter the **grid pitch**: the spacing between adjacent lines, e.g. 10 mm, or 12.7 mm for a
   ½-inch mat. Check the blue dots sit on *every* grid line. If they mark only the thicker
   major lines, enter the major spacing as the pitch.
   If no grid is found (status line says why), click 4 grid intersections around the part
   yourself and enter how many squares the rectangle spans across and down. *Across* means the
   left-right direction as seen in the photo.
4. On *Calibration → Find Object* turn on **Remove Grid Lines**. Set the line colour (e.g.
   *Light lines* for a green mat with white lines) and a line width slightly above the real width
   (1 mm suits most mats).
5. Pick the threshold that separates part from mat. For a light part on a dark mat use
   *Binary* with a threshold between the two brightnesses. For a dark part on a light grid the
   default *Adaptive* usually works.

### Hand-traced outline (recommended)

1. Lay the part on plain or grid paper. Trace round it with a marker held upright against the
   part. Trace holes from the inside. Close the line (gaps under 1.5 mm are bridged).
   A **coloured** marker (blue, red, green) is best: it is picked out by colour, so grid lines,
   shadows, pencil, and the part itself (if left on the scanner) are ignored. A **black** marker
   works if the part is removed first; lines thinner than 0.4 mm (grid, pencil) are ignored.
2. **Scan** at 100% (300 dpi is plenty) and save as PNG or JPEG, or **photograph** the page from
   above.
3. *Details*: choose *A hand-traced marker line*, then
   - scan: *Flatbed scan* (DPI is read from the file; check it, or type it in), or
   - photo: *Grid / reference points* and pick 4 corners (paper corners with size 210 × 297, or
     grid crossings), or *Paper sheet* for automatic edge detection.
4. *Calibration → Traced Line*: *Automatic* marker usually works. Use *Grow outline by* for extra
   clearance, or a negative value if your pen rides away from the part (thick nib held at an angle).

Measured on synthetic traced sheets (wrench with a hole; blue/red/black marker; grid paper;
shadow; part left on the scanner; 4000×3000 perspective photo): mean edge error 0.07–0.11 mm,
95th percentile ≤ 0.2 mm, through the full browser pipeline and SVG export.

### Large printed calibration sheet

1. Open **Calibration Sheet**. Enter the reference size you need, choose the paper, and download
   the PDF.
2. Print at **100% / Actual size** and check the 100 mm bar on page 1.
3. Trim each sheet along its dashed line (labels say *trim left* / *trim top*). Overlap the sheets
   so the cross-hairs and the frame line up, then tape them on the back.
4. Photograph the part inside the frame. On *Details* choose **Grid / reference points**, click
   the 4 inner frame corners and enter the reference size printed on the sheet.

## How grid detection works

`lib/opencv/grid/` runs in its own Web Worker, so the page doesn't freeze:

1. **Candidates**: the photo is reduced to 1600 px with area averaging. OpenCV's
   `goodFeaturesToTrack` then finds corner-like points, and each is snapped to its exact crossing
   with the same least-squares sub-pixel solver used for manual clicks.
2. **Spacing and directions**: peaks of the neighbour-distance histogram give spacing
   hypotheses (extra points from guide lines or text can fool a plain median). For each one,
   the two dominant neighbour directions are measured.
3. **Lattice growth**: starting from points near the centre, neighbours are found by
   extrapolating the local step, which follows perspective. Each point gets integer grid
   coordinates.
4. **Fit**: a projective transform (homography) from grid coordinates to pixels is fitted to
   *all* linked crossings. Points off the model are discarded with a cut-off capped at 8% of a
   square. Gauss lattice reduction makes sure the two axes are real grid axes, not a diagonal.
   Fits with error above 6% of a square are rejected, never reported as a grid.
5. **Rectangle**: the largest grid rectangle whose 4 corners were detected and whose edges are
   at least 60% covered becomes the reference. Its corners are computed from the fitted
   transform (an average over hundreds of crossings), not from single detections.

## Measured accuracy (synthetic tests)

Automatic detection, no clicks, scored against ground truth:

| Test photo | Grid found | Corner error vs true crossing | Traced part (true size) |
|---|---|---|---|
| Green mat, light 10 mm lines, perspective | 40 × 30, exact | ≤ 0.12 mm | 120.3 × 40.3 mm (120 × 40), hole 14.9 (15) |
| White paper, dark 5 mm lines, rotated 15°, strong perspective | 55 × 38, exact | ≤ 0.09 mm | – |
| ½-inch mat with numbers and 45° guide lines, clipped by photo edge | 30 × 19, exact | ≤ 0.08 mm | 120.1 × 40.5 mm, hole 14.8 |
| 4000 px photo, heavy noise and blur, low contrast | 40 × 30, exact | ≤ 0.22 mm | 120.6 × 40.6 mm |
| Grid rotated 40° | 28 × 28, exact | ≤ 0.12 mm | 136.6 × 34.7 mm (136 × 34) |
| No grid (plain paper) | correctly rejected | – | – |

Earlier manual-click test:

A photo of a 120 × 40 mm bar with a 15 mm hole on a 10 mm-grid mat, shot at an angle, with clicks
deliberately up to ~20 px off, produced an outline of 119.6 × 40.1 mm and a 14.8–14.9 mm hole. The
classic paper-sheet workflow produces byte-identical output to upstream on the project's own test
image.

## Known limitations

- The canvas only arranges organizers on whole grid cells. Free-form placement of bins is not
  supported.
- The finger notch is a round vertical pocket. Other shapes, such as a slot across the tool, are
  not offered yet.
- Chamfer and clearance use rounded offsets of the traced outline. Very small details (below the
  clearance) are smoothed over.

- Grid detection assumes a flat grid and a lens without strong barrel distortion. If the fit
  error is too large it refuses and asks for manual corners rather than guessing.
- Detection cannot know the pitch. If only the thick major lines are visible in the photo, it
  locks onto them, and the pitch you enter must be their spacing. The blue dots show which lines
  were used.
- Very fine grids photographed from far away (crossings less than ~6 px apart at 1600 px) may
  not be detected. Shoot closer, or click the corners manually.
- Corner ordering for reference points now uses the edge closest to horizontal as *across*. This
  works for any click order and rotations up to 45°.

- A grid line running exactly along an edge of the part merges into the outline (a few tenths
  of a mm). Lines crossing the edge are removed. Part features thinner than the *Grid Line
  Width* are erased along with the lines.
- Reference points must enclose the part. The photo is cropped to that rectangle.
- Splits are grid-aligned (whole 42 mm cells) with straight guillotine cuts. No dovetails or
  pins are added. The baseplate keeps the pieces aligned, and they can be glued.
- The fit check uses nominal grid size (cells × 42 mm), which is slightly conservative.

7. **Drawers, Actions menu, finger pulls** (fork 2026.12.14): *Canvas* is renamed *Drawer*
   throughout (Project → Drawer → Baseplate / Organizers → Cutouts; old projects migrate). The
   action bar is replaced by an **Actions ▾** pull-down on the selected tree row. *Fill drawer with
   cells* sets the cell counts from the drawer size. Baseplate fill-gap option explained, offered
   in the new-drawer dialog, margin shaded. Cutout picker shows outline size, cells needed and fit.
   Details has a tool **thickness** field used as the default pocket depth. **Finger pulls** are
   placed by clicking the outline in the cutout properties; pockets, clearance and slots are now
   offset/unioned in 2D with Clipper (new dependency `clipper-lib`) and chamfered with a loft of
   resampled outlines (≈1–3 s per pocket instead of failing on traced outlines). Points mode
   chooses **paper corners** (sheet size) or **grid crossings**, orientation comes from the picked
   corners, and clicks snap to the paper corner. *Filter Objects* became *Choose outlines* (sizes,
   hover highlight, click in image). Traced Line settings have help tips, show the detected marker
   colour, prefill it, and offer an eyedropper; colour detection ignores tinted paper.

8. **Pocket geometry, finger holes, layout** (fork 2026.12.15): the chamfer loft's widened outline
   moves each point along its own normal, limited in narrow gaps and inside bends, so it can't
   twist (`lib/replicad/draw/ChamferOutline.ts`); outlines are simplified first. Cutting tools are
   trimmed so the floor keeps the organizer's wall thickness (`ModelProcessor`). Finger pulls became
   round finger holes placed anywhere from a pop-up (`FingerHoleDialog`), migrated on load.
   Organizer heights entered in mm, magnet/screw as diameters. Calibration page: reference switch
   with a corner-picking pop-up (`ReferenceSwitcher`), bright-paper fallback detection
   (`BrightPaper.ts`), plain photo while using the eyedropper, side-by-side layout at all widths.
   Full menu bar always; whole buttons show the pointer cursor.

9. **Outline drawing, naming, alignment** (fork 2026.12.16): corner picking only on Calibration
   (`input.pickCorners` opens the `ReferenceSwitcher` dialog), floating loupe in
   `ReferencePointPicker`. Traced-line ink strokes (`TraceInk`, `TracedLineSettings`); unticked
   outlines within 4 mm of a ticked one are merged (`lib/data/contour/MergeOutlines.ts`,
   `FilterObjects`), and holes can be toggled. New cutouts are auto-aligned (`AutoAlign.ts`, min-area
   rectangle) and placed along the organizer's long side; 15° rotation snap. Finger hole markers in the
   edit view, chamfered finger holes. Rename action, zoom-all button, no camera refit on selection.

10. **Drawing tools** (fork 2026.12.17): strokes are polylines with a kind (line / pencil / eraser,
    `lib/opencv/trace/InkStroke.ts`; older two-point strokes still load). `InkDrawOverlay` draws
    and edits them over the calibration image (end handles, selection, brush cursor); the Traced
    Line settings register it through `inkEditor` in `ResultContext`. `TraceInk` applies the
    strokes in order. A new upload starts with no strokes or removed holes.

## Files changed

New (editor): `lib/replicad/model/item/canvas/` (Canvas, CanvasLayout),
`lib/replicad/model/Children.ts`, `lib/replicad/model/Migration.ts` (+ tests),
`lib/replicad/model/item/contour/CutoutParams.ts`, `lib/replicad/draw/Cutout.ts`,
`components/editor/mode/edit/EditPanels.tsx`, `components/editor/mode/edit/canvas/CanvasFloor.tsx`,
`components/editor/mode/edit/params/canvas/CanvasEdit.tsx`,
`components/editor/mode/edit/modifications/SplitCutPicker.tsx` + `useSplitCutInteraction.ts`,
`components/editor/scene/FitCameraToCanvas.tsx`, `components/MainContainer.tsx`,
`components/editor/mode/edit/ui/action/add/AddOrganizer.tsx`.

New: `lib/opencv/grid/` (GridLattice, GridDetector, GridWorker, useGridDetection + tests),
`lib/calibration/CalibrationSheet.ts`, `lib/opencv/processor/ManualCorners.ts`,
`lib/opencv/processor/steps/RemoveGridLines.ts`, `lib/replicad/model/item/gridfinity/BedSplit.ts`
(+ tests), `components/details/ReferencePointPicker.tsx`,
`components/calibration-sheet/CalibrationSheetGenerator.tsx`, `app/calibration-sheet/page.tsx`,
`components/editor/mode/edit/params/gridfinity/PrinterBedSplit.tsx`.

Modified: Details form, Find Paper / Find Object settings, paper-outline step, paper-extract
step and image warper (ordered reference corners; paper mode unchanged), step list,
paper sizes, split panel, navbar, dictionaries (en, lv), changelog.
