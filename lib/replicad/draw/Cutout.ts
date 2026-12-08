import Point from "@/lib/data/Point";
import { draw, drawCircle, Drawing, Shape3D } from "replicad";
import ContourPoints, {
  queryContourList,
} from "@/lib/data/contour/ContourPoints";
import CutoutParams from "../model/item/contour/CutoutParams";

// Tools reach this far above the top face, so the cut never leaves a
// paper-thin skin where faces would otherwise coincide.
const OVERSHOOT = 1;

const drawContour = (points: Point[]): Drawing => {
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
  return { outer: drawContour(outer.points), holes: holes.map((it) => drawContour(it.points)) };
};

const offsetDrawing = (drawing: Drawing, distance: number) =>
  distance == 0 ? drawing : drawing.offset(distance, { lineJoinType: "round" });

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
  const { outer, holes } = outlinesOf(contourPoints);
  const outerWithClearance = offsetDrawing(outer, params.clearance);
  const islands = holes.map((hole) => offsetDrawing(hole, -params.clearance));

  let tool: Shape3D;
  if (params.chamfer > 0) {
    const chamfer = Math.min(params.chamfer, height);
    const sections = [
      outerWithClearance.sketchOnPlane("XY", -chamfer),
      offsetDrawing(outerWithClearance, chamfer + OVERSHOOT).sketchOnPlane(
        "XY",
        OVERSHOOT
      ),
    ];
    tool = (outerWithClearance.sketchOnPlane("XY", -height) as any).loftWith(
      chamfer < height ? sections : sections.slice(1),
      { ruled: true }
    ) as Shape3D;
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
  return tool;
};
