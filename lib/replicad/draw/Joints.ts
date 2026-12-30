import { draw, drawRoundedRectangle, loft, makeBox, Shape3D } from "replicad";
import Point from "@/lib/data/Point";

// Dovetail clip joining baseplate pieces. Sizes match the test print that
// fitted (Baseplate dovetail clip test): a bowtie 10 mm long, 1.6 mm wide at
// the seam and 3 mm at the ends, in a 2 mm socket pressed in from below.
export const CLIP = {
  halfLength: 5,
  neck: 1.6,
  head: 3,
  depth: 2,
  // The clip stops short of the socket's top, so it never lifts the plate.
  recess: 0.2,
  mouthChamfer: 0.3,
  edgeChamfer: 0.2,
  defaultFit: -0.02,
};

// Biscuit joining split organizer pieces: a flat plate standing on edge
// across the seam, with one crush rib along a face for a snug press fit.
export const BISCUIT = {
  length: 16,
  thickness: 2.4,
  maxHeight: 6,
  minHeight: 3,
  // Space below the biscuit to the organizer's underside.
  bottom: 0.8,
  // Solid material kept around the slot.
  margin: 1,
  clearance: 0.1,
  endClearance: 0.3,
  ribHeight: 0.3,
  ribWidth: 1,
};

// Bowtie outline along +X, centred on the origin, grown by `grow` on every side.
const bowtie = (halfLength: number, neck: number, head: number, grow = 0): Point[] => {
  const base: Point[] = [
    { x: -halfLength, y: -head / 2 },
    { x: 0, y: -neck / 2 },
    { x: halfLength, y: -head / 2 },
    { x: halfLength, y: head / 2 },
    { x: 0, y: neck / 2 },
    { x: -halfLength, y: head / 2 },
  ];
  return grow == 0 ? base : offsetPolygon(base, grow);
};

// Mitred outward offset; the point count stays the same, so offsets can be
// lofted together.
const offsetPolygon = (points: Point[], distance: number): Point[] => {
  const n = points.length;
  const area = points.reduce((sum, p, i) => {
    const q = points[(i + 1) % n];
    return sum + p.x * q.y - q.x * p.y;
  }, 0);
  const sign = area > 0 ? 1 : -1;
  const lines = points.map((p, i) => {
    const q = points[(i + 1) % n];
    const length = Math.hypot(q.x - p.x, q.y - p.y);
    const nx = (sign * (q.y - p.y)) / length;
    const ny = (sign * -(q.x - p.x)) / length;
    return { p: { x: p.x + nx * distance, y: p.y + ny * distance }, d: { x: q.x - p.x, y: q.y - p.y } };
  });
  return lines.map((line, i) => {
    const prev = lines[(i - 1 + n) % n];
    const cross = prev.d.x * line.d.y - prev.d.y * line.d.x;
    if (Math.abs(cross) < 1e-9) return line.p;
    const t = ((line.p.x - prev.p.x) * line.d.y - (line.p.y - prev.p.y) * line.d.x) / cross;
    return { x: prev.p.x + prev.d.x * t, y: prev.p.y + prev.d.y * t };
  });
};

const polygonDrawing = (points: Point[]) => {
  const pen = draw([points[0].x, points[0].y]);
  points.slice(1).forEach((p) => pen.lineTo([p.x, p.y]));
  return pen.close();
};

const placed = (shape: Shape3D, center: Point, alongX: boolean, z: number) =>
  shape.rotate(alongX ? 0 : 90, [0, 0, 0], [0, 0, 1]).translate([center.x, center.y, z]) as Shape3D;

// Socket cut into the underside of a baseplate (bottom at z = 0 before
// placing): the bowtie, with a lead-in chamfer at its mouth.
export const drawClipSocket = (center: Point, alongX: boolean, z0: number): Shape3D => {
  const { halfLength, neck, head, depth, mouthChamfer } = CLIP;
  const below = 1;
  const outline = (grow: number, z: number) =>
    (polygonDrawing(bowtie(halfLength, neck, head, grow)).sketchOnPlane("XY", z) as any).wire;
  const tool = loft(
    [
      outline(mouthChamfer + below, -below),
      outline(0, mouthChamfer),
      outline(0, depth),
    ],
    { ruled: true }
  ) as unknown as Shape3D;
  return placed(tool, center, alongX, z0);
};

// One clip, lying on the print bed, long axis along X. A negative fit makes
// it that much larger than the socket on each side (a press fit).
export const drawClip = (fit: number): Shape3D => {
  const { halfLength, neck, head, depth, recess, edgeChamfer } = CLIP;
  const thick = depth - recess;
  const outline = (grow: number, z: number) =>
    (polygonDrawing(bowtie(halfLength - fit, neck - 2 * fit, head - 2 * fit, grow)).sketchOnPlane("XY", z) as any).wire;
  return loft(
    [
      outline(-edgeChamfer, 0),
      outline(0, edgeChamfer),
      outline(0, thick - edgeChamfer),
      outline(-edgeChamfer, thick),
    ],
    { ruled: true }
  ) as unknown as Shape3D;
};

// Slot for a biscuit across a seam, in the organizer's frame. `alongX`: the
// biscuit's length runs along X (the seam runs along Y).
export const drawBiscuitSlot = (center: Point, alongX: boolean, height: number): Shape3D => {
  const { length, thickness, bottom, clearance, endClearance } = BISCUIT;
  const halfLength = length / 2 + endClearance;
  const halfThick = thickness / 2 + clearance;
  const box = makeBox(
    [-halfLength, -halfThick, bottom - clearance],
    [halfLength, halfThick, bottom + height + clearance]
  ) as Shape3D;
  return placed(box, center, alongX, 0);
};

// A biscuit lying on the print bed: its length along X, its height along Y,
// with the crush rib along the top face.
export const drawBiscuit = (height: number): Shape3D => {
  const { length, thickness, ribHeight, ribWidth } = BISCUIT;
  const plate = drawRoundedRectangle(length, height, 1)
    .sketchOnPlane("XY")
    .extrude(thickness) as Shape3D;
  const ribLength = length - 4;
  const rib = draw([-ribWidth / 2, 0])
    .lineTo([ribWidth / 2, 0])
    .lineTo([0, ribHeight])
    .close()
    .sketchOnPlane("YZ")
    .extrude(ribLength)
    .translate([-ribLength / 2, 0, thickness]) as Shape3D;
  return plate.fuse(rib) as Shape3D;
};

// Foot biscuit: a flat plate lying inside the two halves of a Gridfinity foot
// that a split line crosses through the middle of the cell, below the floor,
// so it takes no storage space and works in hollow bins too. Sizes from the
// test print that fitted (Foot biscuit test print 1x2, 2026-12-30): 0.3 mm rib.
export const FOOT_BISCUIT = {
  length: 16,
  width: 10,
  thickness: 1.6,
  // Slot: 0.2 mm wider, 0.3 mm longer at each end, 0.2 mm taller than the plate.
  slotLength: 16.6,
  slotWidth: 10.4,
  slotHeight: 1.8,
  // Slot floor above the organizer's underside (the feet are 5 mm tall).
  slotBottom: 1.7,
  ribHeight: 0.3,
  ribWidth: 1,
  ribLength: 12,
  corner: 1,
};

// Height of the Gridfinity feet below the organizer body's bottom (z = 0).
export const FOOT_HEIGHT = 5;

// Slot for a foot biscuit, in the organizer's frame. `alongX`: the biscuit's
// length runs along X (the seam runs along Y).
export const drawFootBiscuitSlot = (center: Point, alongX: boolean): Shape3D => {
  const { slotLength, slotWidth, slotHeight, slotBottom } = FOOT_BISCUIT;
  const z0 = -FOOT_HEIGHT + slotBottom;
  const box = makeBox(
    [-slotLength / 2, -slotWidth / 2, z0],
    [slotLength / 2, slotWidth / 2, z0 + slotHeight]
  ) as Shape3D;
  return placed(box, center, alongX, 0);
};

// A foot biscuit lying on the print bed, its length along X, rib on top.
export const drawFootBiscuit = (): Shape3D => {
  const { length, width, thickness, ribHeight, ribWidth, ribLength, corner } = FOOT_BISCUIT;
  const plate = drawRoundedRectangle(length, width, corner)
    .sketchOnPlane("XY")
    .extrude(thickness) as Shape3D;
  const rib = draw([-ribWidth / 2, 0])
    .lineTo([ribWidth / 2, 0])
    .lineTo([0, ribHeight])
    .close()
    .sketchOnPlane("YZ")
    .extrude(ribLength)
    .translate([-ribLength / 2, 0, thickness]) as Shape3D;
  return plate.fuse(rib) as Shape3D;
};
