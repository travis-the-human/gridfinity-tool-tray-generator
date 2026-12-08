import Item from "../Item";
import ModelData from "../ModelData";
import { childItemsOf, modificationsOf } from "../Children";

const findById = (data: ModelData, id?: string) => {
  const findInList = (items: Item[]): Item | undefined => {
    for (const item of items) {
      if (item.id == id) {
        return item;
      }
      for (const nested of [childItemsOf(item), modificationsOf(item)]) {
        if (!nested) continue;
        const result = findInList(nested);
        if (result) return result;
      }
    }
  };
  return findInList(data.items);
};

export default findById;
