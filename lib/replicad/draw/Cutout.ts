import Point from "@/lib/data/Point";
import { draw, drawCircle, Drawing, Shape3D } from "replicad";
import ContourPoints, {
  queryContourList,
} from "@/lib/data/contour/ContourPoints";
import CutoutParams, {
  fingerPullSettingsOf,
} from "../model/item/contour/CutoutParams";
import { pullPlacementOf } from "../model/item/contour/FingerPull";
import {
  offsetPolygon,
  perimeterOf,
  resampleClosed,
  slotPolygon,
  startingNear,
  unionPolygons,
} from "./PolygonOffset";

// Tools reach this far above the top face, so the cut never leaves a
// paper-thin skin where faces would otherwise coincide.
const OVERSHOOT = 1;

// Closed polyline drawing. Repeated points (zero-length segments) make
// replicad fail, so near-duplicates are skipped.
const drawContour = (input: Point[]): Drawing => {
  const points: Point[] = [];
  input.forEach((it) => {
    const last = points[points.length - 1];
    if (!last || Math.hypot(it.x - last.x, it.y - last.y) > 1e-4) points.push(it);
  });
  while (
    points.length > 3 &&
    Math.hypot(points[0].x - points[points.length - 1].x, points[0].y - points[points.length - 1].y) <= 1e-4
  ) {
    points.pop();
  }
  const pen = draw();
  pen.movePointerTo([points[0].x, points[0].y]);
  for (let i = 1; i < points.length; i++) {
    pen.lineTo([points[i].x, points[i].y]);
  }
  return pen.close();
};

const outlinesOf = (contourPoints: ContourPoints[]) => {
  const { findLargestContourOf } = queryContourList(contourPoints);
  const { contour: outer } = findLargestContourOf();
  const holes = contourPoints.filter((it) => it != outer);
  return { outerPoints: outer.points, holePoints: holes.map((it) => it.points) };
};

// Finger pulls: slots across the pocket edge, deeper than the floor, so a
// finger can get beside and under the tool. Each is a rounded slot centred
// on the outline (grown by the clearance), reaching `reach` outside and
// `inset` inside. Returned as 2D outlines: they are merged into the pocket
// outline (so they get the lead-in chamfer too) and extended below the
// floor separately.
const fingerPullSlotsOf = (outerPoints: Point[], params: CutoutParams): Point[][] => {
  const pulls = fingerPullSettingsOf(params);
  if (pulls.positions.length == 0 || pulls.width <= 0) return [];
  const length = Math.max(pulls.width, pulls.reach + pulls.inset);
  const shift = (pulls.reach - pulls.inset) / 2;
  return pulls.positions.map((position) => {
    const { edge, normal } = pullPlacementOf(outerPoints, position);
    const center = {
      x: edge.x + normal.x * (params.clearance + shift),
      y: edge.y + normal.y * (params.clearance + shift),
    };
    return slotPolygon(center, normal, length, pulls.width);
  });
};

const sectionCountFor = (points: Point[]) =>
  Math.min(900, Math.max(160, Math.round(perimeterOf(points) / 0.5)));

// Pocket with a 45° lead-in chamfer, as one ruled loft through the pocket
// outline at the bottom, at the start of the chamfer, and widened just above
// the top. A loft needs sections with the same number of edges; offsetting
// adds round corners, so both outlines are resampled to the same count.
const chamferedPocketOf = (
  pocket: Point[],
  height: number,
  chamferSize: number
): Shape3D => {
  const chamfer = Math.min(chamferSize, height);
  const count = sectionCountFor(pocket);
  const bottom = resampleClosed(pocket, count);
  const top = startingNear(
    resampleClosed(offsetPolygon(pocket, chamfer + OVERSHOOT), count),
    bottom[0]
  );
  const bottomOutline = drawContour(bottom);
  const sections = [
    bottomOutline.sketchOnPlane("XY", -chamfer),
    drawContour(top).sketchOnPlane("XY", OVERSHOOT),
  ];
  return (bottomOutline.sketchOnPlane("XY", -height) as any).loftWith(
    chamfer < height ? sections : sections.slice(1),
    { ruled: true }
  ) as Shape3D;
};

// Pocket for a tool: the traced outline grown by the clearance, extruded
// down from the organizer top (z = 0), plus an optional lead-in chamfer and
// finger notch. Holes in the outline stay as islands.
//
// With a chamfer the pocket is a single ruled loft through three outlines
// (bottom, start of the chamfer, widened outline just above the top), so no
// slow boolean is needed to join the chamfer to the pocket.
export const drawCutout = (
  contourPoints: ContourPoints[],
  height: number,
  params: CutoutParams
): Shape3D => {
  const { outerPoints, holePoints } = outlinesOf(contourPoints);
  const slots = fingerPullSlotsOf(outerPoints, params);
  const outline = offsetPolygon(outerPoints, params.clearance);
  const pocket = slots.length > 0 ? unionPolygons([outline, ...slots]) : outline;
  const outerWithClearance = drawContour(pocket);
  // Islands shrink by the clearance; one that vanishes is dropped.
  const islands = holePoints
    .map((hole) => offsetPolygon(hole, -params.clearance))
    .filter((it) => it.length >= 3)
    .map(drawContour);

  let tool: Shape3D;
  if (params.chamfer > 0) {
    tool = chamferedPocketOf(pocket, height, params.chamfer);
  } else {
    tool = outerWithClearance
      .sketchOnPlane("XY")
      .extrude(height)
      .translateZ(-height) as Shape3D;
  }

  islands.forEach((island) => {
    tool = tool.cut(
      island
        .sketchOnPlane("XY", -height - 1)
        .extrude(height + OVERSHOOT + 2) as Shape3D
    );
  });

  if (params.fingerNotch && params.notchDiameter > 0) {
    const depth = params.notchDepth > 0 ? params.notchDepth : height;
    const center = outerWithClearance.boundingBox.center;
    const notch = drawCircle(params.notchDiameter / 2)
      .translate(center[0] + params.notchOffsetX, center[1] + params.notchOffsetY)
      .sketchOnPlane("XY", -depth)
      .extrude(depth + OVERSHOOT) as Shape3D;
    tool = tool.fuse(notch);
  }

  // The finger pulls go deeper than the floor: one prism per slot, from
  // below the floor to a little above it (overlapping the pocket).
  const extraDepth = fingerPullSettingsOf(params).extraDepth;
  if (slots.length > 0 && extraDepth > 0) {
    const below = slots
      .map((slot) =>
        drawContour(slot)
          .sketchOnPlane("XY", -height - extraDepth)
          .extrude(extraDepth + 0.5) as Shape3D
      )
      .reduce((all, prism) => all.fuse(prism));
    tool = tool.fuse(below);
  }
  return tool;
};
