# Gridfinity Tool Tray Generator

Photograph or trace your tools, and get 3D-printable [Gridfinity](https://gridfinity.xyz/) organizers with a pocket for each tool.

**Live site:** https://travis-the-human.github.io/gridfinity-tool-tray-generator/

This is a fork of [Outline App](https://github.com/georgslazdans/outline-app) by Georgs Lazdans ([outline.georgs.lv](https://outline.georgs.lv/)). Everything runs in your browser: photos, outlines and projects are stored locally in your browser and never uploaded.

## What this fork adds

- **Calibration** beyond a single sheet: large printed calibration sheets, cutting mats and printed grids (automatic grid detection), flatbed scans, and picking the 4 paper corners by hand with a magnifier.
- **Hand-traced outlines**: trace around a tool with a marker, then follow the line by colour. Draw, erase and redraw parts of the outline with line, pencil and eraser tools; close gaps to pocket areas such as the space between pliers jaws.
- **Projects with drawers, organizers and cutouts**: lay out several organizers in a drawer, with baseplates, dimension labels, renaming and straightening tools to X/Y.
- **Pockets made for real use**: lead-in chamfers, a floor never thinner than the wall, round finger holes anywhere around a tool, sizes in mm.
- **Printer-bed splitting**: organizers and baseplates larger than your printer are split automatically.

See the in-app [changelog](app/changelog/page.mdx) for every release and [FORK-CHANGES.md](FORK-CHANGES.md) for technical notes.

This fork was developed with [Claude](https://claude.ai) (Anthropic), which wrote the code changes at the direction of the repository owner.

## License

AGPL-3.0, like the original. See [LICENSE](LICENSE).

## Run it locally

Requirements: [Node.js](https://nodejs.org/) 20 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000. `npm run build` creates the static site in `out/`.

The live site is built and published to GitHub Pages by `.github/workflows/pages.yml` on every push to `develop`.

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

## Support the original author

If you find this project useful, consider supporting Georgs Lazdans, who wrote the original Outline App, on Ko-Fi.

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/L3L41134QC)

## Ideas for Future

These are just here for my own brainstorming and I give **no promises** that any of these will actually be worked on.

### Automatic Detection of Settings

Settings could be guessed by using Machine Learning algorithms and the trained model set could be plenty fast enough to be executed on each picture. If they are accurate enough, then calibration step might be even skipped. 

- Create separate repository application, that can accept valid image and settings.
  - Should be agreed on by the user
  - Add automatic upload of individual contours or all contours that are actually used inside the editor
- Train the model on the data
  - Tensorflow.js seems like a good candidate, since there would be less glue code
- Add option to details form to use the trained model

### Bulk Processing

If the machine learning algorithm works good, then having an option to bulk process images would speed up processing a lot. With many images having a CLI would be much easier to handle and optimize the workflow, e.g. download images from local/cloud storage, rename them and run processing on a folder.

- Multi image upload to web app
- CLI version
  - Would require compatibility to import/export between the CLI and the web app

### Automatic Box Creation

Adjusting settings for the box shouldn't be hard when an outline is imported. Would be even nice, if a single image contains multiple objects, then those objects are rotated and moved to take least amount of space as possible. 

This should allow to automate box creation for a fixed height boxes. In other cases where object height is important, then a manual edit or LIDAR based solution could be applied. At the moment there is no API for accessing LIDAR camera in the browsers, so a separate app for capturing the image and data could be created and then imported.

