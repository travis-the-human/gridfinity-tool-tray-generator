import Item from "../Item";
import ItemType from "../ItemType";
import ModelData from "../ModelData";
import { childItemsOf, modificationsOf } from "../Children";

const findByType = (data: ModelData, type: ItemType): Item[] => {
  const findType = (items: Item[]): Item[] => {
    const result: Item[] = [];
    for (const item of items) {
      if (item.type == type) {
        result.push(item);
      }
      for (const nested of [childItemsOf(item), modificationsOf(item)]) {
        if (nested) result.push(...findType(nested));
      }
    }
    return result;
  };
  return findType(data.items);
};

export default findByType;
