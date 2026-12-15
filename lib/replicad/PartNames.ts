import ModelData from "./model/ModelData";
import Item from "./model/Item";
import ItemType from "./model/ItemType";
import Drawer from "./model/item/drawer/Drawer";
import Gridfinity from "./model/item/gridfinity/Gridfinity";
import Baseplate from "./model/item/baseplate/Baseplate";
import { SplitModification } from "./model/item/gridfinity/SplitModification";
import { baseplateLayoutOf } from "./model/item/baseplate/BaseplateLayout";
import { organizersOf } from "./model/item/drawer/DrawerLayout";

// File names for the parts processModelData returns, in the same order:
// baseplate pieces first, then each organizer (or its split pieces).
export const partNamesOf = (data: ModelData): string[] => {
  const drawer = data.items[0] as (Item & Drawer) | undefined;
  if (!drawer || drawer.type != ItemType.Drawer) return [];
  const names: string[] = [];
  const baseplate = drawer.items.find((it) => it.type == ItemType.Baseplate) as
    | (Item & Baseplate)
    | undefined;
  if (baseplate) {
    const layout = baseplateLayoutOf(drawer.params, baseplate.params);
    layout.pieces.forEach((piece) =>
      names.push(
        layout.pieces.length == 1
          ? "baseplate"
          : `baseplate-${piece.index + 1}-of-${layout.pieces.length}`
      )
    );
  }
  organizersOf(drawer).forEach((organizer: Item & Gridfinity) => {
    const split = organizer.modifications?.find(
      (it) => it.type == ItemType.GridfinitySplit
    ) as (Item & SplitModification) | undefined;
    const pieces = split && split.cuts.length > 0 ? split.cuts.length + 1 : 1;
    for (let i = 0; i < pieces; i++) {
      names.push(pieces == 1 ? organizer.name : `${organizer.name}-part-${i + 1}`);
    }
  });
  return names;
};
