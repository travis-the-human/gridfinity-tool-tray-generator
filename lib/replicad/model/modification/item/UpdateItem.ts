import Item from "../../Item";
import {
  childItemsOf,
  modificationsOf,
  withChildItems,
  withModifications,
} from "../../Children";

const updateItem = (item: Item, items: Item[]): Item[] => {
  return items.map((it) => {
    if (it.id == item.id) {
      return item;
    }
    let result = it;
    const children = childItemsOf(result);
    if (children) result = withChildItems(result, updateItem(item, children));
    const modifications = modificationsOf(result);
    if (modifications) {
      result = withModifications(result, updateItem(item, modifications));
    }
    return result;
  });
};

export default updateItem;
