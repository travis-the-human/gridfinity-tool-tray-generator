import {
  addHolesInFace,
  draw,
  drawRoundedRectangle,
  loft,
  makeFace,
  makeSolid,
  Shape3D,
  weldShellsAndFaces,
} from "replicad";
import { BaseplatePiece } from "../model/item/baseplate/BaseplateLayout";
import { ORGANIZER_FLOOR } from "../model/item/drawer/DrawerLayout";
import { DrawerParams } from "../model/item/drawer/Drawer";
import { ClipPosition } from "../model/item/baseplate/BaseplateJoints";
import { drawClipSocket } from "./Joints";

// Gridfinity baseplate pocket, bottom to top (standard profile: 0.7 mm 45°,
// 1.8 mm vertical, 2.15 mm 45°). The very top is stopped 0.2 mm short so the
// walls between cells end in a 0.4 mm flat ridge instead of a knife edge;
// the pocket below is unchanged, so bins fit exactly as on a full-height
// plate.
const RIDGE = 0.4;
const PROFILE_HEIGHT = 4.65;
export const BASEPLATE_HEIGHT = PROFILE_HEIGHT - RIDGE / 2;
const OUTER_RADIUS = 4;

type Section = { inset: number; radius: number; z: number };

const pocketSections = (): Section[] => [
  { inset: 2.85, radius: 1.15, z: 0 },
  { inset: 2.15, radius: 1.85, z: 0.7 },
  { inset: 2.15, radius: 1.85, z: 2.5 },
  { inset: RIDGE / 2, radius: OUTER_RADIUS - RIDGE / 2, z: BASEPLATE_HEIGHT },
];

const wireOfDrawing = (drawing: any, z: number) =>
  drawing.sketchOnPlane("XY", z).wire;

// Rectangle with a 4 mm radius only on the chosen corners (lower-left,
// lower-right, upper-right, upper-left), so split pieces meet squarely.
const pieceOutline = (piece: BaseplatePiece) => {
  const { minX, maxX, minY, maxY, roundCorners } = piece;
  const r = roundCorners.map((it) => (it ? OUTER_RADIUS : 0));
  const pen = draw([minX + r[0], minY]).lineTo([maxX - r[1], minY]);
  if (r[1]) pen.threePointsArcTo([maxX, minY + r[1]], arcMid(maxX - r[1], minY + r[1], r[1], -Math.PI / 4));
  pen.lineTo([maxX, maxY - r[2]]);
  if (r[2]) pen.threePointsArcTo([maxX - r[2], maxY], arcMid(maxX - r[2], maxY - r[2], r[2], Math.PI / 4));
  pen.lineTo([minX + r[3], maxY]);
  if (r[3]) pen.threePointsArcTo([minX, maxY - r[3]], arcMid(minX + r[3], maxY - r[3], r[3], (3 * Math.PI) / 4));
  pen.lineTo([minX, minY + r[0]]);
  if (r[0]) pen.threePointsArcTo([minX + r[0], minY], arcMid(minX + r[0], minY + r[0], r[0], (-3 * Math.PI) / 4));
  return pen.close();
};

const arcMid = (cx: number, cy: number, r: number, angle: number): [number, number] => [
  cx + r * Math.cos(angle),
  cy + r * Math.sin(angle),
];

// Builds the piece directly from its faces (bottom, top, outer wall and one
// lofted wall per pocket), welded into a solid. This needs no boolean
// operations, so even a whole drawer of cells takes seconds, not minutes.
// The result is in the drawer frame (grid centre at the origin), standing on
// the drawer floor.
export const drawBaseplatePiece = (
  piece: BaseplatePiece,
  drawer: DrawerParams,
  clips: ClipPosition[] = []
): Shape3D => {
  const { gridSize } = drawer;
  const sections = pocketSections();
  const z0 = ORGANIZER_FLOOR;
  // Cells are placed from the grid, not the outline, which may include the
  // drawer margin.
  const originX = (-drawer.xCount * gridSize) / 2;
  const originY = (-drawer.yCount * gridSize) / 2;
  const outline = pieceOutline(piece);
  const holeWire = (cx: number, cy: number, section: Section) => {
    const size = gridSize - 2 * section.inset;
    return wireOfDrawing(
      drawRoundedRectangle(size, size, section.radius).translate(
        originX + (cx + 0.5) * gridSize,
        originY + (cy + 0.5) * gridSize
      ),
      z0 + section.z
    );
  };
  const cells: [number, number][] = [];
  for (let cx = piece.cellX0; cx < piece.cellX1; cx++) {
    for (let cy = piece.cellY0; cy < piece.cellY1; cy++) cells.push([cx, cy]);
  }
  const bottomSection = sections[0];
  const topSection = sections[sections.length - 1];
  const top = z0 + topSection.z;
  const bottom = addHolesInFace(
    makeFace(wireOfDrawing(outline, z0)),
    cells.map(([cx, cy]) => holeWire(cx, cy, bottomSection))
  );
  const topFace = addHolesInFace(
    makeFace(wireOfDrawing(outline, top)),
    cells.map(([cx, cy]) => holeWire(cx, cy, topSection))
  );
  const outerWall = loft(
    [wireOfDrawing(outline, z0), wireOfDrawing(outline, top)],
    { ruled: true },
    true
  );
  const pocketWalls = cells.map(([cx, cy]) =>
    loft(
      sections.map((section) => holeWire(cx, cy, section)),
      { ruled: true },
      true
    )
  );
  const shell = weldShellsAndFaces([
    bottom,
    topFace,
    outerWall as any,
    ...(pocketWalls as any[]),
  ]);
  let solid = makeSolid([shell]) as Shape3D;
  // Each piece gets its half of the dovetail sockets on its edges.
  const near = 0.01;
  clips
    .filter(
      (it) =>
        it.x >= piece.minX - near && it.x <= piece.maxX + near &&
        it.y >= piece.minY - near && it.y <= piece.maxY + near
    )
    .forEach((it) => {
      solid = solid.cut(drawClipSocket({ x: it.x, y: it.y }, it.alongX, z0)) as Shape3D;
    });
  return solid;
};
