import { Shape3D } from "replicad";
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
import Canvas from "./model/item/canvas/Canvas";
import { migrateModelData } from "./model/Migration";
import {
  organizerOffsetOf,
  organizersOf,
} from "./model/item/canvas/CanvasLayout";
import Baseplate from "./model/item/baseplate/Baseplate";
import { baseplateLayoutOf } from "./model/item/baseplate/BaseplateLayout";
import { drawBaseplatePiece } from "./draw/Baseplate";

type Organizer = Item & Gridfinity;

const modelOf = (item: Item): ReplicadModelData | undefined => {
  let model;
  if (
    item.type == ItemType.GridfinitySplit ||
    item.type == ItemType.ContourShell ||
    item.type == ItemType.Canvas ||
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
const organizerModelOf = (organizer: Organizer): ReplicadModelData => {
  let result = drawItem(organizer) as Shape3D;
  (organizer.items ?? []).forEach((child) => {
    const model = modelOf(child);
    if (model) {
      result = processBooleanOperation(
        result,
        model as Shape3D,
        child.booleanOperation
      ) as Shape3D;
    }
  });
  return result;
};

const splitOf = (organizer: Organizer) =>
  organizer.modifications?.find(
    (it) => it.type == ItemType.GridfinitySplit
  ) as (Item & SplitModification) | undefined;

// One printable part per organizer, or per split piece, placed where the
// organizer sits on the canvas.
const organizerPartsOf = (
  canvas: Canvas,
  organizer: Organizer
): ReplicadModelData[] => {
  const model = organizerModelOf(organizer);
  const split = splitOf(organizer);
  const parts =
    split && split.cuts.length > 0
      ? cutModel(model, split.cuts, organizer.params)
      : [model];
  const offset = organizerOffsetOf(canvas.params, organizer);
  return parts.map(
    (it) => (it as Shape3D).translate([offset.x, offset.y, offset.z]) as Shape3D
  );
};

export const baseplateOf = (canvas: Canvas) =>
  canvas.items.find((it) => it.type == ItemType.Baseplate) as
    | (Item & Baseplate)
    | undefined;

// One printable part per baseplate piece, in the canvas frame.
const baseplatePartsOf = (canvas: Canvas): ReplicadModelData[] => {
  const baseplate = baseplateOf(canvas);
  if (!baseplate) return [];
  const layout = baseplateLayoutOf(canvas.params, baseplate.params);
  return layout.pieces.map((piece) => drawBaseplatePiece(piece, canvas.params));
};

// Renders the first canvas of the data: the editor passes only the canvas
// being viewed.
export const processModelData = (data: ModelData): ReplicadModelData[] => {
  if (!data.items || data.items.length <= 0) {
    throw new Error("Add a canvas to the project first.");
  }
  const migrated = migrateModelData(data);
  const canvas = migrated.items[0] as Item & Canvas;
  const organizers = organizersOf(canvas);
  if (organizers.length == 0 && !baseplateOf(canvas)) {
    throw new Error("Add an organizer or a baseplate to the canvas first.");
  }
  return [
    ...baseplatePartsOf(canvas),
    ...organizers.flatMap((it) => organizerPartsOf(canvas, it)),
  ];
};
