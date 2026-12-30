import Item from "./Item";
import ItemType from "./ItemType";
import ModelData from "./ModelData";
import BooleanOperation from "./BooleanOperation";
import Gridfinity from "./item/gridfinity/Gridfinity";
import { textStyleOf } from "./item/TextItem";
import { textSurfaceOf } from "./item/TextSurface";
import { isFlatItem } from "./FlatItems";

// Rules the editor keeps true after every change:
// - nothing is added to an organizer by a cut/union switch (removed in fork
//   2026.12.24): tool cutouts and shapes always cut, text has its own style;
// - text on an organizer lies flat on its top face or a cutout's floor,
//   turned only about Z; tool cutouts and box/cylinder shapes turn only about Z.
const normalizeChildren = (items: Item[], organizer?: Item & Gridfinity): Item[] => {
  let changed = false;
  const result = items.map((item) => {
    let next = item;
    if (item.type == ItemType.Text) {
      const style = textStyleOf(item as any);
      const translation = item.translation ?? { x: 0, y: 0, z: 0 };
      const rotation = item.rotation ?? { x: 0, y: 0, z: 0 };
      // On the organizer's top, or on the floor of the cutout under its centre.
      const top = organizer ? textSurfaceOf(organizer, item as any).z : translation.z;
      if (
        (item as any).style != style ||
        item.booleanOperation != BooleanOperation.CUT ||
        translation.z != top ||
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
    }
    if ("items" in next && Array.isArray((next as any).items)) {
      const children = (next as any).items as Item[];
      const nested = normalizeChildren(
        children,
        next.type == ItemType.Gridfinity ? (next as Item & Gridfinity) : organizer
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
