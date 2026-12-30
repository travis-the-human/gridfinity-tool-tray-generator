import { draw, makeSphere, sketchCircle, sketchRectangle } from "replicad";
import Point from "@/lib/data/Point";
import { chamferedPocketOf } from "./Cutout";
import PrimitiveParams, {
  BoxParams,
  CapsuleParams,
  CylinderParams,
  SphereParams,
} from "../model/item/PrimitiveParams";
import PrimitiveType from "../model/item/PrimitiveType";
import ReplicadModelData from "./ReplicadModelData";

export const roundedRectanglePoints = (width: number, length: number, radius: number): Point[] => {
  const r = Math.max(0, Math.min(radius, width / 2 - 0.01, length / 2 - 0.01));
  if (r <= 0) {
    return [
      { x: -width / 2, y: -length / 2 },
      { x: width / 2, y: -length / 2 },
      { x: width / 2, y: length / 2 },
      { x: -width / 2, y: length / 2 },
    ];
  }
  const steps = 8;
  const corners = [
    { x: width / 2 - r, y: -length / 2 + r, start: -90 },
    { x: width / 2 - r, y: length / 2 - r, start: 0 },
    { x: -width / 2 + r, y: length / 2 - r, start: 90 },
    { x: -width / 2 + r, y: -length / 2 + r, start: 180 },
  ];
  return corners.flatMap((c) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const a = ((c.start + (90 * i) / steps) * Math.PI) / 180;
      return { x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a) };
    })
  );
};

const drawBox = (params: BoxParams): ReplicadModelData => {
  const radius = Math.max(0, params.cornerRadius ?? 0);
  const chamfer = Math.max(0, params.chamfer ?? 0);
  if (radius <= 0 && chamfer <= 0) {
    return sketchRectangle(params.width, params.length).extrude(params.height);
  }
  const outline = roundedRectanglePoints(params.width, params.length, radius);
  // Same pocket shape as a tool cutout: the top of the box is its z = height.
  const pocket = chamfer > 0 ? chamferedPocketOf(outline, params.height, chamfer) : undefined;
  if (pocket) return pocket.translate([0, 0, params.height]);
  const pen = draw([outline[0].x, outline[0].y]);
  outline.slice(1).forEach((p) => pen.lineTo([p.x, p.y]));
  return pen.close().sketchOnPlane("XY").extrude(params.height);
};

const drawCylinder = (params: CylinderParams): ReplicadModelData => {
  return sketchCircle(params.radius).extrude(params.height);
};

const drawSphere = (params: SphereParams): ReplicadModelData => {
  return makeSphere(params.radius);
};

const drawCapsule = (params: CapsuleParams): ReplicadModelData => {
  const cylinder = sketchCircle(params.radius).extrude(params.middleHeight);
  return cylinder
    .fuse(makeSphere(params.radius))
    .fuse(makeSphere(params.radius).translateZ(params.middleHeight));
};

export const drawPrimitive = (params: PrimitiveParams): ReplicadModelData => {
  switch (params.type) {
    case PrimitiveType.BOX:
      return drawBox(params);
    case PrimitiveType.CYLINDER:
      return drawCylinder(params);
    case PrimitiveType.SPHERE:
      return drawSphere(params);
    case PrimitiveType.CAPSULE:
      return drawCapsule(params);
  }
};
