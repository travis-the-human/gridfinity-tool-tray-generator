import ModelData from "../../ModelData";
import ItemType from "../../ItemType";
import GridfinityParams from "./GridfinityParams";
import Item from "../../Item";
import { v4 as randomUUID } from "uuid";
import { ItemModification } from "../Modification";
import Point from "@/lib/data/Point";
import { zeroPoint } from "@/lib/Point3D";

const HEIGHT_UNIT = 7;
// Height of the stacking lip above the nominal bin height, in mm.
export const LIP_HEIGHT = 4.4;

// A Gridfinity box is an "organizer": a bin placed on the drawer grid,
// holding its own cutouts and other items as children.
type Gridfinity = {
  type: ItemType.Gridfinity;
  params: GridfinityParams;
  modifications?: ItemModification[];
  items?: Item[];
  // Lower-left grid cell on the drawer.
  cell?: Point;
};

export const gridfinityItemOf = (
  params: GridfinityParams,
  items: Item[] = [],
  cell: Point = { x: 0, y: 0 }
): Item & Gridfinity => {
  return {
    id: randomUUID(),
    type: ItemType.Gridfinity,
    name: "Organizer",
    params: params,
    modifications: [],
    items,
    cell,
    translation: zeroPoint(),
    rotation: zeroPoint(),
  };
};

// Height of the top surface (where cutouts start), measured from the
// organizer's own origin.
export const organizerTopOf = (item: Gridfinity) => {
  const { params } = item;
  return params.keepFull
    ? convertGridfinityHeightUnits(params.height)
    : convertGridfinityHeightUnits(params.insideHeight);
};

// Total printed height of the bin including feet and lip, in mm.
export const organizerTotalHeightOf = (params: GridfinityParams) =>
  params.height * HEIGHT_UNIT + (params.includeLip ? LIP_HEIGHT : 0);

const findGridfinity = (items: Item[]): (Item & Gridfinity) | undefined => {
  for (const item of items) {
    if (item.type == ItemType.Gridfinity) return item;
    if (item.type == ItemType.Drawer || item.type == ItemType.Group) {
      const found = findGridfinity(item.items);
      if (found) return found;
    }
  }
};

const findOrganizerOf = (
  items: Item[],
  id: string,
  organizer?: Item & Gridfinity
): (Item & Gridfinity) | undefined => {
  for (const item of items) {
    const current = item.type == ItemType.Gridfinity ? item : organizer;
    if (item.id == id) return current;
    const children =
      item.type == ItemType.Drawer || item.type == ItemType.Group
        ? item.items
        : item.type == ItemType.Gridfinity
          ? [...(item.items ?? []), ...(item.modifications ?? [])]
          : [];
    const found = findOrganizerOf(children as Item[], id, current);
    if (found) return found;
  }
};

// The organizer an item belongs to (itself, or its nearest ancestor), or
// the first organizer of the model.
export const organizerOf = (
  modelData: ModelData,
  itemId?: string
): (Item & Gridfinity) | undefined => {
  if (itemId) {
    const found = findOrganizerOf(modelData.items, itemId);
    if (found) return found;
  }
  return findGridfinity(modelData.items);
};

export const gridfinityHeightOf = (modelData: ModelData, itemId?: string) => {
  const item = organizerOf(modelData, itemId);
  return item ? organizerTopOf(item) : 0;
};

export const convertGridfinityHeightUnits = (gridfinityHeightUnit: number) => {
  return (gridfinityHeightUnit - 1) * HEIGHT_UNIT + 2;
};

export default Gridfinity;
