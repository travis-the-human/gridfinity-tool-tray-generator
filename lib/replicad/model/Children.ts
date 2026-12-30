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
    case ItemType.Primitive:
      return (item as any).items;
    default:
      return undefined;
  }
};

// A tool cutout can hold text (it moves and copies with the cutout).
export const holdsText = (item: Item): boolean =>
  item.type == ItemType.Contour ||
  (item.type == ItemType.Primitive && ["box", "cylinder"].includes((item as any).params?.type));

export const withChildItems = (item: Item, items: Item[]): Item => {
  if (!isContainer(item) && !holdsText(item)) return item;
  return { ...item, items } as Item;
};

const FINGER_HOLES_SUFFIX = ":finger-pockets";

// The row standing for a tool pocket's finger pockets (see ItemType.FingerHoles).
export const fingerHolesRowOf = (item: Item): Item | undefined => {
  if (item.type != ItemType.Contour) return undefined;
  const holes = (item as any).cutout?.fingerHoles;
  if (!holes || holes.length == 0) return undefined;
  return {
    id: item.id + FINGER_HOLES_SUFFIX,
    type: ItemType.FingerHoles,
    name: "Finger Pockets",
    contourId: item.id,
  } as unknown as Item;
};

export const isFingerHolesRowId = (id?: string) => !!id && id.endsWith(FINGER_HOLES_SUFFIX);
export const contourIdOfFingerHolesRow = (id: string) => id.slice(0, -FINGER_HOLES_SUFFIX.length);

export const modificationsOf = (item: Item): Item[] | undefined => {
  const row = fingerHolesRowOf(item);
  if ((item.type == ItemType.Gridfinity || item.type == ItemType.Contour) && (item.modifications || row)) {
    return [...((item.modifications ?? []) as Item[]), ...(row ? [row] : [])];
  }
};

// The finger-pockets row is never saved as a modification.
export const withModifications = (item: Item, modifications: Item[]): Item => {
  const kept = modifications.filter((it) => (it.type as ItemType) != ItemType.FingerHoles);
  if (kept.length == 0 && !(item as any).modifications) return item;
  return { ...item, modifications: kept } as Item;
};
