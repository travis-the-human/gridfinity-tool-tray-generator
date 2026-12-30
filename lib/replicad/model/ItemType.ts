enum ItemType {
  Drawer = "drawer",
  Primitive = "primitive",
  Contour = "contour",
  Gridfinity = "gridfinity",
  Group = "group",
  Text = "text",
  GridfinitySplit = "gridfinity-split",
  ContourShell = "contour-shell",
  Baseplate = "baseplate",
  // A tool pocket's finger pockets, shown as their own row in the tree; not
  // saved as an item (the holes live on the tool pocket).
  FingerHoles = "finger-holes",
}

// The names the app uses for each kind of item: tree tooltips, panel titles
// and the Actions menu all read them from here.
const NAMES: { [type in ItemType]: string } = {
  [ItemType.Drawer]: "Drawer",
  [ItemType.Primitive]: "Bonus Pocket",
  [ItemType.Contour]: "Tool Pocket",
  [ItemType.Gridfinity]: "Organizer",
  [ItemType.Group]: "Group",
  [ItemType.Text]: "Text",
  [ItemType.GridfinitySplit]: "Split",
  [ItemType.ContourShell]: "Shell",
  [ItemType.Baseplate]: "Baseplate",
  [ItemType.FingerHoles]: "Finger Pockets",
};

export const nameItemTypeOf = (item: ItemType): string => NAMES[item] ?? item.valueOf();

export default ItemType;
