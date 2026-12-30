import ModelData from "./model/ModelData";
import Item from "./model/Item";
import ItemType from "./model/ItemType";
import Drawer from "./model/item/drawer/Drawer";
import Gridfinity, { isHollowOrganizer } from "./model/item/gridfinity/Gridfinity";
import { isMidCellCut } from "./model/item/gridfinity/FootBiscuits";
import { placedTextsOf } from "./model/item/PlacedText";
import Baseplate from "./model/item/baseplate/Baseplate";
import { SplitModification } from "./model/item/gridfinity/SplitModification";
import { baseplateLayoutOf } from "./model/item/baseplate/BaseplateLayout";
import { organizersOf } from "./model/item/drawer/DrawerLayout";
import { clipPositionsOf, clipsEnabled } from "./model/item/baseplate/BaseplateJoints";
import { TextStyle, textStyleOf } from "./model/item/TextItem";
import { DEFAULT_PART_COLOR } from "@/lib/data/FilamentColors";

export const baseplatePartName = (index: number, count: number) =>
  count == 1 ? "baseplate" : `baseplate-${index + 1}-of-${count}`;

export const organizerPartName = (organizer: Item, index: number, count: number) =>
  count == 1 ? organizer.name : `${organizer.name}-part-${index + 1}`;

// Names of the parts the model processor builds, in the same order:
// baseplate pieces, each organizer (or its split pieces), then the loose
// joint pieces. Biscuits are listed for every split organizer, though one
// with no room for them gets none.
export const partNamesOf = (data: ModelData): string[] => {
  const drawer = data.items[0] as (Item & Drawer) | undefined;
  if (!drawer || drawer.type != ItemType.Drawer) return [];
  const names: string[] = [];
  const joints: string[] = [];
  const baseplate = drawer.items.find((it) => it.type == ItemType.Baseplate) as
    | (Item & Baseplate)
    | undefined;
  if (baseplate) {
    const layout = baseplateLayoutOf(drawer.params, baseplate.params);
    layout.pieces.forEach((piece) => names.push(baseplatePartName(piece.index, layout.pieces.length)));
    if (clipsEnabled(baseplate.params) && clipPositionsOf(layout, drawer.params).length > 0) {
      joints.push("baseplate-clips");
    }
  }
  organizersOf(drawer).forEach((organizer: Item & Gridfinity) => {
    const split = organizer.modifications?.find((it) => it.type == ItemType.GridfinitySplit) as
      | (Item & SplitModification)
      | undefined;
    const pieces = split && split.cuts.length > 0 ? split.cuts.length + 1 : 1;
    for (let i = 0; i < pieces; i++) names.push(organizerPartName(organizer, i, pieces));
    const color = (organizer.params.color ?? DEFAULT_PART_COLOR).toLowerCase();
    const separateText = placedTextsOf(organizer).map((placed) => placed.text).filter((it) => {
      const style = textStyleOf(it as any);
      return (
        style == TextStyle.EMBEDDED ||
        (style == TextStyle.RAISED && (it as any).color && (it as any).color.toLowerCase() != color)
      );
    });
    separateText.forEach((_, i) =>
      names.push(`${organizer.name}-text${separateText.length > 1 ? `-${i + 1}` : ""}`)
    );
    // Hollow bins only get biscuits in the feet, from splits through the middle of cells.
    const hasBiscuits =
      pieces > 1 &&
      split?.biscuits !== false &&
      (!isHollowOrganizer(organizer) || split!.cuts.some(isMidCellCut));
    if (hasBiscuits) joints.push(`${organizer.name}-biscuits`);
  });
  return [...names, ...joints];
};
