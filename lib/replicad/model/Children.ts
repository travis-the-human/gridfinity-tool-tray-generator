import Item from "./Item";
import ItemType from "./ItemType";

// Items that hold other items: groups, the canvas and organizers.
export const isContainer = (item: Item): boolean =>
  item.type == ItemType.Group ||
  item.type == ItemType.Canvas ||
  item.type == ItemType.Gridfinity;

export const childItemsOf = (item: Item): Item[] | undefined => {
  switch (item.type) {
    case ItemType.Group:
    case ItemType.Canvas:
      return item.items;
    case ItemType.Gridfinity:
      return item.items ?? [];
    default:
      return undefined;
  }
};

export const withChildItems = (item: Item, items: Item[]): Item => {
  if (!isContainer(item)) return item;
  return { ...item, items } as Item;
};

export const modificationsOf = (item: Item): Item[] | undefined => {
  if (
    (item.type == ItemType.Gridfinity || item.type == ItemType.Contour) &&
    item.modifications
  ) {
    return item.modifications as Item[];
  }
};

export const withModifications = (item: Item, modifications: Item[]): Item =>
  ({ ...item, modifications }) as Item;
