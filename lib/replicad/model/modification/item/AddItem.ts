import Item from "../../Item";
import { childItemsOf, withChildItems } from "../../Children";
import updateItem from "./UpdateItem";

const addItem = (item: Item, items: Item[], group?: Item): Item[] => {
  if (!group) {
    return [...items, item];
  } else {
    const updatedGroup = withChildItems(group, [
      ...(childItemsOf(group) ?? []),
      item,
    ]);
    return updateItem(updatedGroup, items);
  }
};

export default addItem;
