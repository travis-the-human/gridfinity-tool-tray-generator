import Point3D from "@/lib/Point3D";
import Item from "../../Item";
import ItemType from "../../ItemType";
import Drawer, { DrawerParams } from "./Drawer";
import Gridfinity, { convertGridfinityHeightUnits, organizerTopOf, organizerTotalHeightOf } from "../gridfinity/Gridfinity";
import GridfinityParams from "../gridfinity/GridfinityParams";
import Point from "@/lib/data/Point";
import { worldChildrenOf } from "../GroupFrames";

type Organizer = Item & Gridfinity;

// Bins stand on their feet, which reach 5 mm below the organizer origin.
export const ORGANIZER_FLOOR = -5;

export const organizersOf = (drawer: Drawer): Organizer[] =>
  drawer.items.filter((it) => it.type == ItemType.Gridfinity) as Organizer[];

// Organizer origin (centre of the bin, top of the feet) on a drawer whose
// centre is the scene origin. With the drawer given, a stacked organizer is
// raised onto the ones below it.
export const organizerOffsetOf = (
  canvasParams: DrawerParams,
  organizer: Gridfinity,
  drawer?: Drawer
): Point3D => {
  const { gridSize, xCount, yCount } = canvasParams;
  const cell = organizer.cell ?? { x: 0, y: 0 };
  return {
    x: -(xCount * gridSize) / 2 + (cell.x + organizer.params.xSize / 2) * gridSize,
    y: -(yCount * gridSize) / 2 + (cell.y + organizer.params.ySize / 2) * gridSize,
    z: drawer ? stackOf(drawer, organizer as Organizer).base : 0,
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

// Stacking: organizers that overlap stack, later ones (in the drawer's list)
// on top of earlier ones. Each rests on the tallest organizer under its
// footprint; its feet sit in that one's stacking lip, so it starts 7 mm per
// height unit higher (the body plus the 5 mm feet).
export type Stack = {
  // Height of the organizer's origin (top of its feet) above where it would
  // stand on the drawer.
  base: number;
  // Organizers it rests on (at the highest level under it).
  restsOn: Organizer[];
  // Organizers under it lower than the ones it rests on.
  lowerUnder: Organizer[];
  // Part of its footprint is over nothing at its level.
  partlySupported: boolean;
};

const seatOf = (organizer: Organizer, base: number) =>
  base + convertGridfinityHeightUnits(organizer.params.height) + 5;

export const stacksOf = (drawer: Drawer): Map<string, Stack> => {
  const organizers = organizersOf(drawer);
  const result = new Map<string, Stack>();
  organizers.forEach((organizer, index) => {
    const rect = rectOf(organizer.cell ?? { x: 0, y: 0 }, organizer.params);
    const under = organizers
      .slice(0, index)
      .filter((other) => overlaps(rect, rectOf(other.cell ?? { x: 0, y: 0 }, other.params)));
    if (under.length == 0) {
      result.set(organizer.id, { base: 0, restsOn: [], lowerUnder: [], partlySupported: false });
      return;
    }
    const seats = under.map((other) => seatOf(other, result.get(other.id)!.base));
    const base = Math.max(...seats);
    const restsOn = under.filter((_, i) => Math.abs(seats[i] - base) < 1e-6);
    const lowerUnder = under.filter((_, i) => seats[i] < base - 1e-6);
    // Check support on a quarter-cell grid of sample points.
    const step = 0.25;
    let partlySupported = false;
    for (let x = rect.x1 + step / 2; x < rect.x2 && !partlySupported; x += step) {
      for (let y = rect.y1 + step / 2; y < rect.y2 && !partlySupported; y += step) {
        const supported = restsOn.some((other) => {
          const r = rectOf(other.cell ?? { x: 0, y: 0 }, other.params);
          return x > r.x1 && x < r.x2 && y > r.y1 && y < r.y2;
        });
        if (!supported) partlySupported = true;
      }
    }
    result.set(organizer.id, { base, restsOn, lowerUnder, partlySupported });
  });
  return result;
};

export const stackOf = (drawer: Drawer, organizer: Organizer): Stack =>
  stacksOf(drawer).get(organizer.id) ?? { base: 0, restsOn: [], lowerUnder: [], partlySupported: false };

// Whether the organizer fits inside the drawer at `cell` (it may stack on
// others there).
export const isCellInside = (drawer: Drawer, params: GridfinityParams, cell: Point): boolean => {
  const rect = rectOf(cell, params);
  return !(
    rect.x1 < -1e-9 ||
    rect.y1 < -1e-9 ||
    rect.x2 > drawer.params.xCount + 1e-9 ||
    rect.y2 > drawer.params.yCount + 1e-9
  );
};

// The drawer with an organizer moved to `cell`. If it now overlaps an
// organizer it didn't overlap before, it goes on top (to the end of the
// list); otherwise the stacking order stays, so a stack's bottom stays at
// the bottom.
export const withOrganizerMoved = (drawer: Drawer, organizer: Organizer, cell: Point): Item[] => {
  const before = rectOf(organizer.cell ?? { x: 0, y: 0 }, organizer.params);
  const after = rectOf(cell, organizer.params);
  const others = organizersOf(drawer).filter((it) => it.id != organizer.id);
  const newlyOverlaps = others.some((other) => {
    const r = rectOf(other.cell ?? { x: 0, y: 0 }, other.params);
    return overlaps(after, r) && !overlaps(before, r);
  });
  const moved = { ...organizer, cell } as Item;
  const items = drawer.items.map((it) => (it.id == organizer.id ? moved : it));
  if (!newlyOverlaps) return items;
  return [...items.filter((it) => it.id != organizer.id), moved];
};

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

// The organizer moved by whole cells, or undefined if that would take it
// off the drawer.
export const movedOrganizerCell = (
  drawer: Drawer,
  organizer: Organizer,
  dx: number,
  dy: number
): Point | undefined => {
  const cell = organizer.cell ?? { x: 0, y: 0 };
  const moved = { x: cell.x + dx, y: cell.y + dy };
  // Organizers may move onto others (they stack), but not off the drawer.
  return isCellInside(drawer, organizer.params, moved) ? moved : undefined;
};

export type OrganizerIssue = {
  organizerId: string;
  message: string;
  // The item inside the organizer the issue is about (a tool cutout).
  itemId?: string;
};

// The pocket floor of a tool cutout (organizer frame, z = 0 at the body's
// bottom), never below the floor limit.
const pocketFloorOf = (organizer: Organizer, cutout: Item) => {
  const top = organizerTopOf(organizer);
  const floor = Math.max(0, organizer.params.wallThickness ?? 0);
  const z = cutout.translation?.z ?? top;
  return Math.max(floor, z - ((cutout as any).height ?? 0));
};

// How far a tool stands above its organizer's top (negative if below it).
export const toolStandOutOf = (organizer: Organizer, cutout: Item): number | undefined => {
  const toolHeight = (cutout as any).toolHeight as number | undefined;
  if (!(toolHeight && toolHeight > 0)) return undefined;
  return pocketFloorOf(organizer, cutout) + toolHeight - organizerTopOf(organizer);
};

export const maxHeightUnitsFor = (
  canvasParams: DrawerParams,
  includeLip: boolean
) => Math.floor((canvasParams.depth - (includeLip ? 4.4 : 0)) / 7 + 1e-9);

export const organizerIssuesOf = (drawer: Drawer): OrganizerIssue[] => {
  const issues: OrganizerIssue[] = [];
  const organizers = organizersOf(drawer);
  const stacks = stacksOf(drawer);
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
    const stack = stacks.get(organizer.id)!;
    const height = stack.base + organizerTotalHeightOf(organizer.params);
    if (height > drawer.params.depth + 1e-9) {
      issues.push({
        organizerId: organizer.id,
        message:
          stack.base > 0
            ? `The stack up to ${organizer.name} is ${height.toFixed(1)} mm tall, more than the ${drawer.params.depth} mm drawer depth.`
            : `${organizer.name} is ${height.toFixed(1)} mm tall, more than the ${drawer.params.depth} mm drawer depth.`,
      });
    }
    // Tools standing up out of their pockets must stay under the drawer's top
    // (the feet stand 5 mm below the organizer's body).
    if (organizer.params.keepFull) {
      worldChildrenOf(organizer)
        .filter((it) => it.type == ItemType.Contour)
        .forEach((cutout) => {
          const toolHeight = (cutout as any).toolHeight as number | undefined;
          if (!(toolHeight && toolHeight > 0)) return;
          const toolTop = 5 + stack.base + pocketFloorOf(organizer, cutout) + toolHeight;
          if (toolTop > drawer.params.depth + 1e-6) {
            const over = toolTop - drawer.params.depth;
            issues.push({
              organizerId: organizer.id,
              itemId: cutout.id,
              message: `${cutout.name} in ${organizer.name} reaches ${toolTop.toFixed(1)} mm, ${over.toFixed(1)} mm above the ${drawer.params.depth} mm drawer height. Make its pocket at least ${over.toFixed(1)} mm deeper or the organizer lower.`,
            });
          }
        });
    }
    stack.restsOn
      .filter((lower) => lower.params.includeLip === false)
      .forEach((lower) =>
        issues.push({
          organizerId: organizer.id,
          message: `${organizer.name} is stacked on ${lower.name}, which has no stacking lip, so it won't stay in place.`,
        })
      );
    if (stack.restsOn.length > 0 && stack.partlySupported) {
      issues.push({
        organizerId: organizer.id,
        message:
          stack.lowerUnder.length > 0
            ? `${organizer.name} rests on organizers of different heights, so it is only partly supported.`
            : `${organizer.name} is only partly supported by the organizer${stack.restsOn.length > 1 ? "s" : ""} below it.`,
      });
    }
  });
  return issues;
};

// Name for a new or copied organizer: "Organizer N+1" (or "Bin N+1" for an
// empty bin), N being the organizers in the drawer now, counting up past any
// name already taken.
export const nextOrganizerName = (drawer: Drawer, hollow = false): string => {
  const prefix = hollow ? "Bin" : "Organizer";
  const names = new Set(organizersOf(drawer).map((it) => it.name));
  let n = organizersOf(drawer).length + 1;
  while (names.has(`${prefix} ${n}`)) n++;
  return `${prefix} ${n}`;
};
