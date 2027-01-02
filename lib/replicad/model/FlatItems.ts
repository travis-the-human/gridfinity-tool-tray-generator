import Item from "./Item";
import ItemType from "./ItemType";
import PrimitiveType from "./item/PrimitiveType";

// Items that lie flat in an organizer and only turn about Z: text, tool
// cutouts, groups, and box and cylinder shapes (they are pockets too). Spheres and
// capsules keep free rotation (a capsule lies on its side by a tilt).
export const isFlatItem = (item: Item): boolean => {
  if (item.type == ItemType.Text || item.type == ItemType.Contour || item.type == ItemType.Group) return true;
  if (item.type == ItemType.Primitive) {
    const type = (item as any).params?.type;
    return type == PrimitiveType.BOX || type == PrimitiveType.CYLINDER;
  }
  return false;
};

// Items drawn see-through in the editor so pocket floors and what sits on
// them show: everything that cuts into an organizer.
export const isCuttingItem = (item: Item): boolean =>
  item.type == ItemType.Contour || item.type == ItemType.Primitive;
