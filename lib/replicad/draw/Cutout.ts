import Point from "@/lib/data/Point";
import { draw, drawCircle, Drawing, Shape3D } from "replicad";
import ContourPoints, {
  queryContourList,
} from "@/lib/data/contour/ContourPoints";
import CutoutParams, {
  fingerHoleSettingsOf,
} from "../model/item/contour/CutoutParams";
import { offsetPolygon } from "./PolygonOffset";
import {
  counterClockwise,
  densifyClosed,
  outwardNormals,
  simplifyClosed,
  widenedOutline,
} from "./ChamferOutline";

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

// Pocket with a 45° lead-in chamfer, as one ruled loft through three copies
// of the pocket outline: at the bottom, where the chamfer starts, and widened
// just above the top. The widened copy moves every point straight out along
// its normal (see ChamferOutline), so point i of each copy lines up with
// point i of the others and the loft cannot twist. In narrow gaps the chamfer
// gets smaller instead of folding over itself.
const chamferedPocketOf = (
  pocket: Point[],
  height: number,
  chamferSize: number
): Shape3D | undefined => {
  const chamfer = Math.min(chamferSize, height);
  // Fewer, longer edges: a traced outline has a point every fraction of a
  // millimetre, and each edge becomes a face.
  const base = counterClockwise(densifyClosed(simplifyClosed(pocket, 0.08), 2.5));
  const normals = outwardNormals(base, 1.5);
  const top = widenedOutline(base, normals, chamfer + OVERSHOOT);
  if (!top) return undefined;
  const bottomOutline = drawContour(base);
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
  const pocket = offsetPolygon(outerPoints, params.clearance);
  const outerWithClearance = drawContour(pocket);
  // Islands shrink by the clearance; one that vanishes is dropped.
  const islands = holePoints
    .map((hole) => offsetPolygon(hole, -params.clearance))
    .filter((it) => it.length >= 3)
    .map(drawContour);

  let tool: Shape3D | undefined;
  if (params.chamfer > 0) {
    tool = chamferedPocketOf(pocket, height, params.chamfer);
  }
  if (!tool) {
    tool = outerWithClearance
      .sketchOnPlane("XY", -height)
      .extrude(height + OVERSHOOT) as Shape3D;
  }

  islands.forEach((island) => {
    tool = tool!.cut(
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
  return tool;
};

// Finger holes of a cutout, in the cutout's own frame: round holes from just
// above the organizer top down to `holeDepth` below the pocket floor, with
// the same 45° lead-in chamfer around the top as the pocket. They are cut
// from the organizer separately (they may sit outside the pocket); where a
// hole overlaps the pocket the two chamfers simply run into each other.
export const drawFingerHoles = (
  height: number,
  params: CutoutParams
): Shape3D[] => {
  const holes = fingerHoleSettingsOf(params);
  if (holes.positions.length == 0 || holes.diameter <= 0) return [];
  const depth = height + holes.depth;
  const radius = holes.diameter / 2;
  const chamfer = Math.max(0, Math.min(params.chamfer, depth));
  return holes.positions.map((it) => {
    const circle = (r: number) => drawCircle(r).translate(it.x, it.y);
    if (chamfer <= 0) {
      return circle(radius).sketchOnPlane("XY", -depth).extrude(depth + OVERSHOOT) as Shape3D;
    }
    const sections = [
      circle(radius).sketchOnPlane("XY", -chamfer),
      circle(radius + chamfer + OVERSHOOT).sketchOnPlane("XY", OVERSHOOT),
    ];
    return (circle(radius).sketchOnPlane("XY", -depth) as any).loftWith(
      chamfer < depth ? sections : sections.slice(1),
      { ruled: true }
    ) as Shape3D;
  });
};
