import { makeBox, makeCompound, Shape3D } from "replicad";
import ItemType from "./model/ItemType";
import ModelData from "./model/ModelData";
import Item from "./model/Item";
import ReplicadModelData from "./draw/ReplicadModelData";
import { drawItem } from "./draw/Draw";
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
  organizersOf,
} from "./model/item/drawer/DrawerLayout";
import Baseplate from "./model/item/baseplate/Baseplate";
import { baseplateLayoutOf } from "./model/item/baseplate/BaseplateLayout";
import { drawBaseplatePiece } from "./draw/Baseplate";
import { drawFingerHoles } from "./draw/Cutout";
import BooleanOperation from "./model/BooleanOperation";
import { isHollowOrganizer, organizerTopOf } from "./model/item/gridfinity/Gridfinity";
import { clipPositionsOf, clipsEnabled } from "./model/item/baseplate/BaseplateJoints";
import { BISCUIT, CLIP, drawBiscuit, drawBiscuitSlot, drawClip } from "./draw/Joints";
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
    model = organizerModelOf(item);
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

// The bin with every child applied in order (cutouts cut, raised items
// fused), in the organizer's own frame.
//
// Nothing cuts deeper than the floor: every cutting tool is trimmed so at
// least the organizer's wall thickness of floor stays under it.
const organizerModelOf = (organizer: Organizer): ReplicadModelData => {
  let result = drawItem(organizer) as Shape3D;
  const floor = Math.max(0, organizer.params.wallThickness ?? 0);
  const keepFloor = (tool: Shape3D): Shape3D => {
    const [[, , zMin]] = tool.boundingBox.bounds;
    if (zMin >= floor - 1e-6) return tool;
    const top = organizerTopOf(organizer) + 1000;
    const span = 10000;
    return tool.intersect(makeBox([-span, -span, floor], [span, span, top])) as Shape3D;
  };
  (organizer.items ?? []).forEach((child) => {
    const model = modelOf(child);
    const cuts =
      child.booleanOperation == undefined ||
      child.booleanOperation == BooleanOperation.CUT;
    if (model) {
      result = processBooleanOperation(
        result,
        cuts ? keepFloor(model as Shape3D) : (model as Shape3D),
        child.booleanOperation
      ) as Shape3D;
    }
    if (child.type == ItemType.Contour && child.cutout && cuts) {
      drawFingerHoles(child.height, child.cutout, child.zones).forEach((hole) => {
        const placed = translateModel(rotateModel(hole, child), child) as Shape3D;
        result = result.cut(keepFloor(placed)) as Shape3D;
      });
    }
  });
  return result;
};

export const splitOf = (organizer: Organizer) =>
  isHollowOrganizer(organizer)
    ? undefined
    : (organizer.modifications?.find(
        (it) => it.type == ItemType.GridfinitySplit
      ) as (Item & SplitModification) | undefined);

export type NamedPart = { name: string; model: ReplicadModelData };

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
// organizer sits on the drawer, plus the biscuits that join split pieces.
const organizerPartsOf = (
  drawer: Drawer,
  organizer: Organizer
): { parts: NamedPart[]; biscuitHeights: number[] } => {
  let model = organizerModelOf(organizer) as Shape3D;
  const split = splitOf(organizer);
  const cuts = split?.cuts ?? [];
  const biscuitHeights: number[] = [];
  if (cuts.length > 0 && split?.biscuits !== false) {
    const slots = cuts.flatMap((cut) => biscuitSlotsOf(model, organizer, cut));
    slots.forEach((slot) => {
      model = model.cut(drawBiscuitSlot({ x: slot.x, y: slot.y }, slot.alongX, slot.height)) as Shape3D;
      biscuitHeights.push(slot.height);
    });
  }
  const pieces = cuts.length > 0 ? cutModel(model, cuts, organizer.params) : [model];
  const offset = organizerOffsetOf(drawer.params, organizer);
  return {
    parts: pieces.map((it, index) => ({
      name: organizerPartName(organizer, index, pieces.length),
      model: (it as Shape3D).translate([offset.x, offset.y, offset.z]) as Shape3D,
    })),
    biscuitHeights,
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
    })),
    clips: clips.length,
  };
};

// Loose joint pieces, laid out flat in a row in front of the drawer.
const rowOf = (shapes: Shape3D[], y: number, pitch: number): Shape3D => {
  const start = (-(shapes.length - 1) * pitch) / 2;
  return makeCompound(
    shapes.map((it, index) => it.translate([start + index * pitch, y, 0]) as Shape3D)
  ) as Shape3D;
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
    joints.push({ name: "baseplate-clips", model: rowOf(clips, rowY, 14) });
    rowY -= 12;
  }
  organizers.forEach((organizer) => {
    const result = organizerPartsOf(drawer, organizer);
    parts.push(...result.parts);
    if (result.biscuitHeights.length > 0) {
      const biscuits = result.biscuitHeights.map((height) => drawBiscuit(height));
      joints.push({ name: `${organizer.name}-biscuits`, model: rowOf(biscuits, rowY, BISCUIT.length + 6) });
      rowY -= BISCUIT.maxHeight + 6;
    }
  });
  return [...parts, ...joints];
};

export const processModelData = (data: ModelData): ReplicadModelData[] =>
  namedPartsOf(data).map((it) => it.model);
