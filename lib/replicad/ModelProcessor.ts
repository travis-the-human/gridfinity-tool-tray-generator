import { makeBox, Shape3D } from "replicad";
import ItemType from "./model/ItemType";
import ModelData from "./model/ModelData";
import Item from "./model/Item";
import ReplicadModelData from "./draw/ReplicadModelData";
import { drawItem, textSolidOf } from "./draw/Draw";
import TextItem, { TextStyle, textStyleOf } from "./model/item/TextItem";
import { DEFAULT_PART_COLOR, contrastingColorOf } from "@/lib/data/FilamentColors";
import { zeroPoint } from "@/lib/Point3D";
import rotateModel from "./transform/RotateModel";
import translateModel from "./transform/TranslateModel";
import processBooleanOperation from "./transform/BooleanOperation";
import cutModel from "./CutModel";
import Gridfinity from "./model/item/gridfinity/Gridfinity";
import { SplitModification } from "./model/item/gridfinity/SplitModification";
import Drawer from "./model/item/drawer/Drawer";
import { migrateModelData } from "./model/Migration";
import {
  organizerOffsetOf,
  stackOf,
  organizersOf,
} from "./model/item/drawer/DrawerLayout";
import Baseplate from "./model/item/baseplate/Baseplate";
import { baseplateLayoutOf } from "./model/item/baseplate/BaseplateLayout";
import { drawBaseplatePiece } from "./draw/Baseplate";
import { drawFingerHoles } from "./draw/Cutout";
import BooleanOperation from "./model/BooleanOperation";
import { isHollowOrganizer, organizerTopOf } from "./model/item/gridfinity/Gridfinity";
import { clipPositionsOf, clipsEnabled } from "./model/item/baseplate/BaseplateJoints";
import {
  BISCUIT,
  CLIP,
  drawBiscuit,
  drawBiscuitSlot,
  drawClip,
  drawFootBiscuit,
  drawFootBiscuitSlot,
  FOOT_BISCUIT,
} from "./draw/Joints";
import { footBiscuitSlotsOf, isMidCellCut } from "./model/item/gridfinity/FootBiscuits";
import { textSurfaceOf } from "./model/item/TextSurface";
import { placedTextsOf } from "./model/item/PlacedText";
import SplitCut, { forSplitCut } from "./model/item/gridfinity/SplitCut";
import { drawerMarginOf } from "./model/item/drawer/Drawer";
import { baseplatePartName, organizerPartName } from "./PartNames";

type Organizer = Item & Gridfinity;

const modelOf = (item: Item): ReplicadModelData | undefined => {
  let model;
  if (
    item.type == ItemType.GridfinitySplit ||
    item.type == ItemType.ContourShell ||
    item.type == ItemType.Drawer ||
    item.type == ItemType.Baseplate
  ) {
    return;
  }
  if (item.type == ItemType.Group) {
    if (item.items.length > 0) {
      model = processItems(item.items)!;
    } else {
      return;
    }
  } else if (item.type == ItemType.Gridfinity) {
    model = organizerModelOf(item).model;
  } else {
    model = drawItem(item);
  }
  model = rotateModel(model, item);
  model = translateModel(model, item);
  return model;
};

const processItems = (items: Item[]) => {
  let base = modelOf(items[0]);
  for (let i = 1; i < items.length; i++) {
    const item = items[i];
    const model = modelOf(item);
    if (model) {
      base = processBooleanOperation(
        base as Shape3D,
        model as Shape3D,
        item.booleanOperation
      );
    } else {
      console.warn("Item doesn't have an model!", item);
    }
  }
  return base;
};

type TextBody = { shape: Shape3D; color: string };

// Text placed on the organizer's top face (organizer frame).
const placedText = (child: Item, z0: number, z1: number, top: number): Shape3D => {
  const solid = textSolidOf(child as any, z0, z1);
  const placed = { ...child, translation: { ...(child.translation ?? zeroPoint()), z: top } };
  return translateModel(rotateModel(solid, placed), placed) as Shape3D;
};

// The bin with every child applied in order (cutouts cut, text raised,
// engraved or embedded), in the organizer's own frame, plus the text that
// prints in another colour as separate bodies.
//
// Nothing cuts deeper than the floor: every cutting tool is trimmed so at
// least the organizer's wall thickness of floor stays under it.
const organizerModelOf = (organizer: Organizer): { model: ReplicadModelData; textBodies: TextBody[] } => {
  let result = drawItem(organizer) as Shape3D;
  const textBodies: TextBody[] = [];
  const color = organizer.params.color ?? DEFAULT_PART_COLOR;
  const floor = Math.max(0, organizer.params.wallThickness ?? 0);
  const top = organizerTopOf(organizer);
  const keepFloor = (tool: Shape3D): Shape3D => {
    const [[, , zMin]] = tool.boundingBox.bounds;
    if (zMin >= floor - 1e-6) return tool;
    const span = 10000;
    return tool.intersect(makeBox([-span, -span, floor], [span, span, top + 1000])) as Shape3D;
  };
  const children = organizer.items ?? [];
  // Cutouts first, so text on a cutout's floor isn't cut away by its pocket.
  children.forEach((child) => {
    if (child.type == ItemType.Text) return;
    const model = modelOf(child);
    if (model) {
      result = processBooleanOperation(result, keepFloor(model as Shape3D), BooleanOperation.CUT) as Shape3D;
    }
    if (child.type == ItemType.Contour && child.cutout) {
      drawFingerHoles(child.height, child.cutout, child.zones).forEach((hole) => {
        const placed = translateModel(rotateModel(hole, child), child) as Shape3D;
        result = result.cut(keepFloor(placed)) as Shape3D;
      });
    }
  });
  // Text on the organizer and text inside tool cutouts (placed in the
  // organizer's frame).
  placedTextsOf(organizer as any).forEach(({ world }) => {
    const text = world as Item & TextItem;
    // On the organizer's top, or on the floor of the cutout under its centre.
    const surface = isHollowOrganizer(organizer) ? top : textSurfaceOf(organizer as any, text).z;
    const style = textStyleOf(text);
    // Cut-in and embedded text never goes below the floor limit.
    const depth = style == TextStyle.RAISED ? Math.max(0.1, text.height) : Math.max(0.1, Math.min(text.height, surface - floor));
    const textColor = text.color ?? (style == TextStyle.EMBEDDED ? contrastingColorOf(color) : color);
    if (style == TextStyle.RAISED) {
      const body = placedText(text, 0, depth, surface);
      if (textColor.toLowerCase() == color.toLowerCase()) result = result.fuse(body) as Shape3D;
      else textBodies.push({ shape: body, color: textColor });
    } else {
      result = result.cut(keepFloor(placedText(text, -depth, 1, surface))) as Shape3D;
      if (style == TextStyle.EMBEDDED) {
        textBodies.push({ shape: placedText(text, -depth, 0, surface), color: textColor });
      }
    }
  });
  return { model: result, textBodies };
};

export const splitOf = (organizer: Organizer) =>
  organizer.modifications?.find((it) => it.type == ItemType.GridfinitySplit) as
    | (Item & SplitModification)
    | undefined;

export type PartKind = "baseplate" | "organizer" | "joint" | "text";

// One printable part. `attachTo` names the part a separate-colour body
// (text) belongs with, so colour-aware exports keep them together.
export type NamedPart = {
  name: string;
  model: ReplicadModelData;
  color: string;
  kind: PartKind;
  attachTo?: string;
  // Height a stacked organizer (and its text) sits at in the drawer; only the
  // Render view uses it, exports keep every part on the bed.
  lift?: number;
};

type BiscuitSlot = { x: number; y: number; alongX: boolean; height: number };

// Where biscuits fit across one split line, in the organizer's frame: up to
// two, kept clear of every pocket by the solid margin around the slot.
const biscuitSlotsOf = (model: Shape3D, organizer: Organizer, cut: SplitCut): BiscuitSlot[] => {
  const { gridSize, xSize, ySize } = organizer.params;
  const { length, thickness, bottom, margin, maxHeight, minHeight } = BISCUIT;
  const height = Math.min(maxHeight, organizerTopOf(organizer) - bottom - margin);
  if (height < minHeight) return [];
  const vertical = forSplitCut(cut).isVertical();
  const x0 = (-xSize * gridSize) / 2;
  const y0 = (-ySize * gridSize) / 2;
  // Position of the seam across it, and its extent along it.
  const seam = vertical ? x0 + cut.start.x * gridSize : y0 + cut.start.y * gridSize;
  const from = vertical ? y0 + cut.start.y * gridSize : x0 + cut.start.x * gridSize;
  const to = vertical ? y0 + cut.end.y * gridSize : x0 + cut.end.x * gridSize;
  const reach = length / 2 + margin;
  const zTop = bottom + height + margin;
  const band = vertical
    ? makeBox([seam - reach, from, 0.3], [seam + reach, to, zTop])
    : makeBox([from, seam - reach, 0.3], [to, seam + reach, zTop]);
  // Empty space in that band (pockets, rounded ends) blocks a stretch of the seam.
  const empty = (band as Shape3D).cut(model) as Shape3D;
  const blocked = empty.solids.map((solid) => {
    const [[minX, minY], [maxX, maxY]] = solid.boundingBox.bounds;
    return vertical ? [minY, maxY] : [minX, maxX];
  });
  const half = thickness / 2 + margin;
  const free = (at: number) =>
    at - half >= from && at + half <= to && blocked.every(([a, b]) => at + half <= a || at - half >= b);
  const nearestFree = (target: number) => {
    for (let step = 0; step <= (to - from) / 0.5; step++) {
      for (const at of [target + step * 0.5, target - step * 0.5]) if (free(at)) return at;
    }
    return undefined;
  };
  const picks: number[] = [];
  [from + (to - from) / 4, from + (3 * (to - from)) / 4].forEach((target) => {
    const at = nearestFree(target);
    if (at != undefined && picks.every((it) => Math.abs(it - at) >= 2 * half + 2)) picks.push(at);
  });
  return picks.map((at) =>
    vertical
      ? { x: seam, y: at, alongX: true, height }
      : { x: at, y: seam, alongX: false, height }
  );
};

// One printable part per organizer, or per split piece, placed where the
// organizer sits on the drawer, plus text bodies in another colour and the
// biscuits that join split pieces.
const organizerPartsOf = (
  drawer: Drawer,
  organizer: Organizer
): { parts: NamedPart[]; biscuitHeights: number[]; footBiscuits: number } => {
  const built = organizerModelOf(organizer);
  let model = built.model as Shape3D;
  const color = organizer.params.color ?? DEFAULT_PART_COLOR;
  const split = splitOf(organizer);
  const cuts = split?.cuts ?? [];
  const biscuitHeights: number[] = [];
  let footBiscuits = 0;
  if (cuts.length > 0 && split?.biscuits !== false) {
    // A split through the middle of cells gets a flat biscuit in each foot it
    // halves; one along cell boundaries gets upright biscuits in the solid
    // material (solid organizers only: a hollow bin has none there).
    const footSlots = cuts.filter(isMidCellCut).flatMap((cut) => footBiscuitSlotsOf(organizer.params, cut));
    const wallSlots = isHollowOrganizer(organizer)
      ? []
      : cuts.filter((cut) => !isMidCellCut(cut)).flatMap((cut) => biscuitSlotsOf(model, organizer, cut));
    wallSlots.forEach((slot) => {
      model = model.cut(drawBiscuitSlot({ x: slot.x, y: slot.y }, slot.alongX, slot.height)) as Shape3D;
      biscuitHeights.push(slot.height);
    });
    footSlots.forEach((slot) => {
      model = model.cut(drawFootBiscuitSlot({ x: slot.x, y: slot.y }, slot.alongX)) as Shape3D;
    });
    footBiscuits = footSlots.length;
  }
  const pieces = (cuts.length > 0 ? cutModel(model, cuts, organizer.params) : [model]) as Shape3D[];
  const offset = organizerOffsetOf(drawer.params, organizer);
  const lift = stackOf(drawer, organizer).base;
  const names = pieces.map((_, index) => organizerPartName(organizer, index, pieces.length));
  // Each text body goes with the piece that holds its middle.
  const pieceOf = (body: Shape3D) => {
    const [[x0, y0], [x1, y1]] = body.boundingBox.bounds;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const index = pieces.findIndex((piece) => {
      const [[a0, b0], [a1, b1]] = piece.boundingBox.bounds;
      return cx >= a0 && cx <= a1 && cy >= b0 && cy <= b1;
    });
    return names[Math.max(0, index)];
  };
  const textParts: NamedPart[] = built.textBodies.map((body, index) => ({
    name: `${organizer.name}-text${built.textBodies.length > 1 ? `-${index + 1}` : ""}`,
    attachTo: pieceOf(body.shape),
    color: body.color,
    kind: "text",
    lift,
    model: body.shape.translate([offset.x, offset.y, offset.z]) as Shape3D,
  }));
  return {
    parts: [
      ...pieces.map((it, index) => ({
        name: names[index],
        color,
        kind: "organizer" as PartKind,
        lift,
        model: it.translate([offset.x, offset.y, offset.z]) as Shape3D,
      })),
      ...textParts,
    ],
    biscuitHeights,
    footBiscuits,
  };
};

export const baseplateOf = (drawer: Drawer) =>
  drawer.items.find((it) => it.type == ItemType.Baseplate) as
    | (Item & Baseplate)
    | undefined;

// One printable part per baseplate piece, in the drawer frame, plus the
// number of dovetail clips its seams need.
const baseplatePartsOf = (drawer: Drawer): { parts: NamedPart[]; clips: number } => {
  const baseplate = baseplateOf(drawer);
  if (!baseplate) return { parts: [], clips: 0 };
  const layout = baseplateLayoutOf(drawer.params, baseplate.params);
  const clips = clipsEnabled(baseplate.params) ? clipPositionsOf(layout, drawer.params) : [];
  return {
    parts: layout.pieces.map((piece) => ({
      name: baseplatePartName(piece.index, layout.pieces.length),
      model: drawBaseplatePiece(piece, drawer.params, clips),
      color: baseplate.params.color ?? DEFAULT_PART_COLOR,
      kind: "baseplate" as PartKind,
    })),
    clips: clips.length,
  };
};

// Loose joint pieces, laid out flat in a row in front of the drawer.
const rowOf = (shapes: Shape3D[], y: number, pitch: number): Shape3D => {
  const start = (-(shapes.length - 1) * pitch) / 2;
  // Fused rather than made a compound: makeCompound has gone missing from
  // production builds of the worker (see Worker.ts). The pieces don't touch,
  // so the result is the same separate solids.
  return shapes
    .map((it, index) => it.translate([start + index * pitch, y, 0]) as Shape3D)
    .reduce((all, it) => all.fuse(it) as Shape3D);
};

// Every printable part of the first drawer of the data, named: the editor
// passes only the drawer being viewed.
export const namedPartsOf = (data: ModelData): NamedPart[] => {
  if (!data.items || data.items.length <= 0) {
    throw new Error("Add a drawer to the project first.");
  }
  const migrated = migrateModelData(data);
  const drawer = migrated.items[0] as Item & Drawer;
  const organizers = organizersOf(drawer);
  if (organizers.length == 0 && !baseplateOf(drawer)) {
    throw new Error("Add an organizer or a baseplate to the drawer first.");
  }
  const { gridSize, yCount, drawerLength = 0 } = drawer.params;
  const front = -Math.max(drawerLength, yCount * gridSize + 2 * drawerMarginOf(drawer.params).y) / 2;
  let rowY = front - 15;
  const baseplate = baseplatePartsOf(drawer);
  const parts: NamedPart[] = [...baseplate.parts];
  const joints: NamedPart[] = [];
  if (baseplate.clips > 0) {
    const fit = baseplateOf(drawer)?.params.clipFit ?? CLIP.defaultFit;
    const clips = Array.from({ length: baseplate.clips }, () => drawClip(fit));
    joints.push({
      name: "baseplate-clips",
      model: rowOf(clips, rowY, 14),
      color: baseplateOf(drawer)?.params.color ?? DEFAULT_PART_COLOR,
      kind: "joint",
    });
    rowY -= 12;
  }
  organizers.forEach((organizer) => {
    const result = organizerPartsOf(drawer, organizer);
    parts.push(...result.parts);
    if (result.biscuitHeights.length > 0 || result.footBiscuits > 0) {
      const biscuits = [
        ...Array.from({ length: result.footBiscuits }, () => drawFootBiscuit()),
        ...result.biscuitHeights.map((height) => drawBiscuit(height)),
      ];
      joints.push({
        name: `${organizer.name}-biscuits`,
        model: rowOf(biscuits, rowY, Math.max(BISCUIT.length, FOOT_BISCUIT.length) + 6),
        color: organizer.params.color ?? DEFAULT_PART_COLOR,
        kind: "joint",
      });
      rowY -= Math.max(result.biscuitHeights.length > 0 ? BISCUIT.maxHeight : 0, FOOT_BISCUIT.width) + 6;
    }
  });
  return [...parts, ...joints];
};

export const processModelData = (data: ModelData): ReplicadModelData[] =>
  namedPartsOf(data).map((it) => it.model);
