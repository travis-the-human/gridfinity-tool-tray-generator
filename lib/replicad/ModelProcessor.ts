import { makeBox, Shape3D } from "replicad";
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
import { organizerTopOf } from "./model/item/gridfinity/Gridfinity";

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

const splitOf = (organizer: Organizer) =>
  organizer.modifications?.find(
    (it) => it.type == ItemType.GridfinitySplit
  ) as (Item & SplitModification) | undefined;

// One printable part per organizer, or per split piece, placed where the
// organizer sits on the drawer.
const organizerPartsOf = (
  drawer: Drawer,
  organizer: Organizer
): ReplicadModelData[] => {
  const model = organizerModelOf(organizer);
  const split = splitOf(organizer);
  const parts =
    split && split.cuts.length > 0
      ? cutModel(model, split.cuts, organizer.params)
      : [model];
  const offset = organizerOffsetOf(drawer.params, organizer);
  return parts.map(
    (it) => (it as Shape3D).translate([offset.x, offset.y, offset.z]) as Shape3D
  );
};

export const baseplateOf = (drawer: Drawer) =>
  drawer.items.find((it) => it.type == ItemType.Baseplate) as
    | (Item & Baseplate)
    | undefined;

// One printable part per baseplate piece, in the drawer frame.
const baseplatePartsOf = (drawer: Drawer): ReplicadModelData[] => {
  const baseplate = baseplateOf(drawer);
  if (!baseplate) return [];
  const layout = baseplateLayoutOf(drawer.params, baseplate.params);
  return layout.pieces.map((piece) => drawBaseplatePiece(piece, drawer.params));
};

// Renders the first drawer of the data: the editor passes only the drawer
// being viewed.
export const processModelData = (data: ModelData): ReplicadModelData[] => {
  if (!data.items || data.items.length <= 0) {
    throw new Error("Add a drawer to the project first.");
  }
  const migrated = migrateModelData(data);
  const drawer = migrated.items[0] as Item & Drawer;
  const organizers = organizersOf(drawer);
  if (organizers.length == 0 && !baseplateOf(drawer)) {
    throw new Error("Add an organizer or a baseplate to the drawer first.");
  }
  return [
    ...baseplatePartsOf(drawer),
    ...organizers.flatMap((it) => organizerPartsOf(drawer, it)),
  ];
};
