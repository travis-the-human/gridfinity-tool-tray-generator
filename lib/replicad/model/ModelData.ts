import Item from "./Item";
import { childItemsOf } from "./Children";

type ModelData = {
  items: Item[];
};

export const ungroupedItemsOf = (groupedItems: Item[]): Item[] => {
  const ungroupedItems: Item[] = [];

  const addItems = (items: Item[]) => {
    items.forEach((item) => {
      ungroupedItems.push(item);
      const children = childItemsOf(item);
      if (children) addItems(children);
    });
  };
  addItems(groupedItems);
  return ungroupedItems;
};

export const findById = (
  modelData: ModelData,
  id?: string
): Item | undefined => {
  if (!id) return;
  return ungroupedItemsOf(modelData.items).find((it) => it.id == id);
};

export default ModelData;
