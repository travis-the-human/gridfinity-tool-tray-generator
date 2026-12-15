import Point3D from "@/lib/Point3D";
import Item from "../../Item";
import ItemType from "../../ItemType";
import Drawer, { DrawerParams } from "./Drawer";
import Gridfinity, { organizerTotalHeightOf } from "../gridfinity/Gridfinity";
import GridfinityParams from "../gridfinity/GridfinityParams";
import Point from "@/lib/data/Point";

type Organizer = Item & Gridfinity;

// Bins stand on their feet, which reach 5 mm below the organizer origin.
export const ORGANIZER_FLOOR = -5;

export const organizersOf = (drawer: Drawer): Organizer[] =>
  drawer.items.filter((it) => it.type == ItemType.Gridfinity) as Organizer[];

// Organizer origin (centre of the bin, top of the feet) on a drawer whose
// centre is the scene origin.
export const organizerOffsetOf = (
  canvasParams: DrawerParams,
  organizer: Gridfinity
): Point3D => {
  const { gridSize, xCount, yCount } = canvasParams;
  const cell = organizer.cell ?? { x: 0, y: 0 };
  return {
    x: -(xCount * gridSize) / 2 + (cell.x + organizer.params.xSize / 2) * gridSize,
    y: -(yCount * gridSize) / 2 + (cell.y + organizer.params.ySize / 2) * gridSize,
    z: 0,
  };
};

type Rect = { x1: number; y1: number; x2: number; y2: number };

const rectOf = (cell: Point, params: GridfinityParams): Rect => ({
  x1: cell.x,
  y1: cell.y,
  x2: cell.x + params.xSize,
  y2: cell.y + params.ySize,
});

const overlaps = (a: Rect, b: Rect) =>
  a.x1 < b.x2 - 1e-9 && b.x1 < a.x2 - 1e-9 && a.y1 < b.y2 - 1e-9 && b.y1 < a.y2 - 1e-9;

export const findFreeCell = (
  drawer: Drawer,
  params: GridfinityParams,
  ignoreId?: string
): Point | undefined => {
  const taken = organizersOf(drawer)
    .filter((it) => it.id != ignoreId)
    .map((it) => rectOf(it.cell ?? { x: 0, y: 0 }, it.params));
  for (let y = 0; y + params.ySize <= drawer.params.yCount + 1e-9; y++) {
    for (let x = 0; x + params.xSize <= drawer.params.xCount + 1e-9; x++) {
      const rect = rectOf({ x, y }, params);
      if (!taken.some((it) => overlaps(it, rect))) return { x, y };
    }
  }
};

// Whether the organizer fits at `cell`: inside the drawer and clear of the
// other organizers.
export const isCellFree = (
  drawer: Drawer,
  params: GridfinityParams,
  cell: Point,
  ignoreId?: string
): boolean => {
  const rect = rectOf(cell, params);
  if (
    rect.x1 < -1e-9 ||
    rect.y1 < -1e-9 ||
    rect.x2 > drawer.params.xCount + 1e-9 ||
    rect.y2 > drawer.params.yCount + 1e-9
  ) {
    return false;
  }
  return !organizersOf(drawer)
    .filter((it) => it.id != ignoreId)
    .some((it) => overlaps(rectOf(it.cell ?? { x: 0, y: 0 }, it.params), rect));
};

// The organizer moved by whole cells, or undefined if that spot is taken
// or outside the drawer.
export const movedOrganizerCell = (
  drawer: Drawer,
  organizer: Organizer,
  dx: number,
  dy: number
): Point | undefined => {
  const cell = organizer.cell ?? { x: 0, y: 0 };
  const moved = { x: cell.x + dx, y: cell.y + dy };
  return isCellFree(drawer, organizer.params, moved, organizer.id) ? moved : undefined;
};

export type OrganizerIssue = {
  organizerId: string;
  message: string;
};

export const maxHeightUnitsFor = (
  canvasParams: DrawerParams,
  includeLip: boolean
) => Math.floor((canvasParams.depth - (includeLip ? 4.4 : 0)) / 7 + 1e-9);

export const organizerIssuesOf = (drawer: Drawer): OrganizerIssue[] => {
  const issues: OrganizerIssue[] = [];
  const organizers = organizersOf(drawer);
  organizers.forEach((organizer, index) => {
    const cell = organizer.cell ?? { x: 0, y: 0 };
    const rect = rectOf(cell, organizer.params);
    if (
      rect.x1 < 0 ||
      rect.y1 < 0 ||
      rect.x2 > drawer.params.xCount + 1e-9 ||
      rect.y2 > drawer.params.yCount + 1e-9
    ) {
      issues.push({
        organizerId: organizer.id,
        message: `${organizer.name} extends outside the drawer.`,
      });
    }
    organizers.slice(index + 1).forEach((other) => {
      if (overlaps(rect, rectOf(other.cell ?? { x: 0, y: 0 }, other.params))) {
        issues.push({
          organizerId: organizer.id,
          message: `${organizer.name} overlaps ${other.name}.`,
        });
      }
    });
    const height = organizerTotalHeightOf(organizer.params);
    if (height > drawer.params.depth + 1e-9) {
      issues.push({
        organizerId: organizer.id,
        message: `${organizer.name} is ${height.toFixed(1)} mm tall, more than the ${drawer.params.depth} mm drawer depth.`,
      });
    }
  });
  return issues;
};
