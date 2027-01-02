# Gridfinity Tool Tray Generator

Photograph or trace your tools, and get 3D-printable [Gridfinity](https://gridfinity.xyz/) organizers with a pocket for each tool.

**Live site:** https://oddments.10mmsocket.duckdns.org/drawer

This is a fork of [Outline App](https://github.com/georgslazdans/outline-app) by Georgs Lazdans ([outline.georgs.lv](https://outline.georgs.lv/)). Everything runs in your browser: photos, outlines and projects are stored locally in your browser and never uploaded.

## What this fork adds

- **Calibration** beyond a single sheet: large printed calibration sheets, cutting mats and printed grids (automatic grid detection), flatbed scans, and picking the 4 paper corners by hand with a magnifier.
- **Hand-traced outlines**: trace around a tool with a marker, then follow the line by colour. Draw, erase and redraw parts of the outline with line, pencil and eraser tools; close gaps to pocket areas such as the space between pliers jaws.
- **Projects with drawers, organizers and cutouts**: lay out several organizers in a drawer, with baseplates, dimension labels, renaming and straightening tools to X/Y.
- **Pockets made for real use**: lead-in chamfers, a floor never thinner than the wall, round finger holes anywhere around a tool, sizes in mm.
- **Printer-bed splitting**: organizers and baseplates larger than your printer are split automatically.

See the in-app [changelog](app/changelog/page.mdx) for every release and [FORK-CHANGES.md](FORK-CHANGES.md) for technical notes.

This fork was developed with [Claude](https://claude.ai) (Anthropic), which wrote the code changes at the direction of the repository owner.

## Changing the look

The site's colours, fonts and sizes are named values in [`app/theme.css`](app/theme.css). Replace that file (keeping the same value names) to apply a different design; the structure that uses the values is in `app/globals.css`. Organizer and baseplate filament colours are chosen in the app, not in the theme.

A self-hosted copy can also be themed without changing the build: have the web server add `<link rel="stylesheet" href="/shared/theme.css">` to each page and serve a file there that sets the same names inside `html .app { … }` (anything left out keeps the built-in value). The app's offline mode always fetches files under `/shared/` from the server first, so an edit shows on the next page load.

## License

AGPL-3.0, like the original. See [LICENSE](LICENSE).

## Run it locally

Requirements: [Node.js](https://nodejs.org/) 20 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000. `npm run build` creates the static site in `out/`.

The live site is self-hosted. `.github/workflows/self-hosted.yml` builds it on every push: `main` goes to the `server-build` branch (the live site) and `develop` to `server-build-test` (the test site), which the server pulls from. Releases go from `develop` to `main` by pull request.

---

## About the original Outline App

This is a app that creates an outline from an image using OpenCv and allows to create a Gridfinity box using the built in editor. This is available online [here](https://outline.georgs.lv/)

## Features

### Contour Detection

Using OpenCV extract objects contours that are placed on top of a uniform paper. Paper detection can be skipped to use with scanned images.

### Box Editor

- Gridfinity Box
  - Box splitting
- Contours
  - Point adding/removing and transformation
  - Offset along normals
  - Contour Splitting
  - Shell
- Text
- Primitives
  - Cube
  - Sphere
  - Cylinder
  - Capsule

## Getting Started

Run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

Please read the `CONTRIBUTING.md` file before creating Pull Requests.

## Self Hosting

Requirements: [Node.js](https://nodejs.org/en)

The `build` command creates static files in folder `out` that can be added to your web server of choice.

```bash
npm install
npm run build
```

### Using Next.js to host

It's possible to start the prod build using Next.js itself.
Remove the `output: "export"` or change it's value from `"export"` to `"standalone"` inside config file `next.config.mjs`. Then just build and start the server.

```bash
npm install
npm run build
npm run start
```
