import Point3D from "../../Point3D";
import BooleanOperation from "./BooleanOperation";
import Gridfinity from "./item/gridfinity/Gridfinity";
import ItemGroup from "./item/ItemGroup";
import Primitive from "./item/Primitive";
import Contour from "./item/contour/Contour";
import TextItem from "./item/TextItem";
import ItemType from "./ItemType";
import Modification from "./item/Modification";
import Drawer from "./item/drawer/Drawer";
import Baseplate from "./item/baseplate/Baseplate";

type Item = {
  id: string;
  name: string;
  translation?: Point3D;
  rotation?: Point3D;
  booleanOperation?: BooleanOperation;
} & (
  | Drawer
  | Gridfinity
  | Contour
  | Primitive
  | ItemGroup
  | TextItem
  | Modification
  | Baseplate
);

export const withoutItemData = (
  item: Item
):
  | Drawer
  | Gridfinity
  | Primitive
  | Contour
  | ItemGroup
  | TextItem
  | Modification
  | Baseplate => {
  if (item.type == ItemType.Gridfinity) {
    // The box mesh depends only on its parameters, not on its contents,
    // name or position on the canvas.
    const {
      id,
      name,
      translation,
      rotation,
      booleanOperation,
      modifications,
      items,
      cell,
      ...rest
    } = item;
    return { ...rest, modifications: [] };
  } else if (item.type == ItemType.Drawer) {
    const { id, translation, rotation, booleanOperation, items, ...rest } =
      item;
    return { ...rest, items: [] };
  } else if (item.type == ItemType.GridfinitySplit) {
    return item;
  } else if (item.type == ItemType.Contour) {
    // Cut and union contours are drawn differently (pocket vs. solid).
    const { id, translation, rotation, ...rest } = item;
    return rest;
  } else {
    const { id, translation, rotation, booleanOperation, ...rest } = item;
    return rest;
  }
};

export const modelKeyOf = (item: Item): string =>
  JSON.stringify(withoutItemData(item));

export default Item;
