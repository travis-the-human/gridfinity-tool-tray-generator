import Item from "./Item";
import ItemType from "./ItemType";
import ModelData from "./ModelData";
import BooleanOperation from "./BooleanOperation";
import Gridfinity, { organizerTopOf } from "./item/gridfinity/Gridfinity";
import PrimitiveType from "./item/PrimitiveType";
import { textStyleOf } from "./item/TextItem";
import { textSurfaceOf } from "./item/TextSurface";
import { isFlatItem } from "./FlatItems";
import { settledTexts } from "./item/PlacedText";
import { Frame, IDENTITY_FRAME, composeFrames, toOrganizerFrame } from "./item/GroupFrames";

// Rules the editor keeps true after every change:
// - nothing is added to an organizer by a cut/union switch (removed in fork
//   2026.12.24): tool cutouts and shapes always cut, text has its own style;
// - text on an organizer lies flat on its top face or a cutout's floor,
//   turned only about Z; tool cutouts and box/cylinder shapes turn only about Z.
// Box and cylinder shapes in an organizer open on its top face: their top
// stays there and Height sets the depth, never below the floor limit.
const pocketOnTop = (item: Item, organizer: Item & Gridfinity, frameZ = 0): Item => {
  if (item.type != ItemType.Primitive) return item;
  const params = (item as any).params;
  if (params?.type != PrimitiveType.BOX && params?.type != PrimitiveType.CYLINDER) return item;
  if (!organizer.params.keepFull) return item;
  const top = organizerTopOf(organizer);
  const floor = Math.max(0, organizer.params.wallThickness ?? 0);
  const height = Math.max(0.1, Math.min(params.height, top - floor));
  const translation = item.translation ?? { x: 0, y: 0, z: 0 };
  const z = top - height - frameZ;
  if (height == params.height && Math.abs(translation.z - z) < 1e-9) return item;
  return { ...item, params: { ...params, height }, translation: { ...translation, z } } as Item;
};

// `frame` places the current container (the organizer itself, a group in it,
// or a pocket) in the organizer's frame; `inPocket` is true inside a pocket.
const normalizeChildren = (
  items: Item[],
  organizer?: Item & Gridfinity,
  frame: Frame = IDENTITY_FRAME,
  inPocket = false
): Item[] => {
  let changed = false;
  const result = items.map((item) => {
    let next = item;
    if (item.type == ItemType.Text) {
      const style = textStyleOf(item as any);
      const translation = item.translation ?? { x: 0, y: 0, z: 0 };
      const rotation = item.rotation ?? { x: 0, y: 0, z: 0 };
      // On the organizer's top, or on the floor of the pocket under its centre
      // (text in a pocket or a group is placed in that container's frame).
      const world = toOrganizerFrame(item, frame);
      const surface = organizer ? textSurfaceOf(organizer, world as any).z : translation.z;
      const top = surface - frame.translation.z;
      if (
        (item as any).style != style ||
        item.booleanOperation != BooleanOperation.CUT ||
        Math.abs(translation.z - top) > 1e-9 ||
        rotation.x != 0 ||
        rotation.y != 0
      ) {
        next = {
          ...item,
          style,
          booleanOperation: BooleanOperation.CUT,
          translation: { ...translation, z: top },
          rotation: { ...rotation, x: 0, y: 0 },
        } as Item;
      }
    } else {
      if (item.booleanOperation == BooleanOperation.UNION) {
        next = { ...item, booleanOperation: BooleanOperation.CUT };
      }
      const rotation = next.rotation;
      if (organizer && isFlatItem(next) && rotation && (rotation.x != 0 || rotation.y != 0)) {
        next = { ...next, rotation: { ...rotation, x: 0, y: 0 } };
      }
      if (organizer && !inPocket) next = pocketOnTop(next, organizer, frame.translation.z);
    }
    // Text belongs to the pocket under its centre (shown under it in the tree).
    if (next.type == ItemType.Gridfinity) {
      const settled = settledTexts(next as Item & Gridfinity);
      if (settled != next) next = settled;
    }
    if ("items" in next && Array.isArray((next as any).items)) {
      const children = (next as any).items as Item[];
      const isOrganizer = next.type == ItemType.Gridfinity;
      const isPocket = (next.type as ItemType) == ItemType.Contour || (next.type as ItemType) == ItemType.Primitive;
      const nested = normalizeChildren(
        children,
        isOrganizer ? (next as Item & Gridfinity) : organizer,
        isOrganizer || !organizer ? IDENTITY_FRAME : composeFrames(frame, next),
        isPocket
      );
      if (nested != children) next = { ...next, items: nested } as Item;
    }
    if (next != item) changed = true;
    return next;
  });
  return changed ? result : items;
};

export const normalizeModelData = (data: ModelData): ModelData => {
  if (!data?.items) return data;
  const items = normalizeChildren(data.items);
  return items == data.items ? data : { ...data, items };
};
