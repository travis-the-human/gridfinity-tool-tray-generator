import Item from "./Item";
import ItemType from "./ItemType";

// Items that hold other items: groups, the drawer and organizers.
export const isContainer = (item: Item): boolean =>
  item.type == ItemType.Group ||
  item.type == ItemType.Drawer ||
  item.type == ItemType.Gridfinity;

export const childItemsOf = (item: Item): Item[] | undefined => {
  switch (item.type) {
    case ItemType.Group:
    case ItemType.Drawer:
      return item.items;
    case ItemType.Gridfinity:
      return item.items ?? [];
    case ItemType.Contour:
      return (item as any).items;
    default:
      return undefined;
  }
};

// A tool cutout can hold text (it moves and copies with the cutout).
export const holdsText = (item: Item): boolean => item.type == ItemType.Contour;

export const withChildItems = (item: Item, items: Item[]): Item => {
  if (!isContainer(item) && !holdsText(item)) return item;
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
