import Item from "../../Item";
import {
  childItemsOf,
  modificationsOf,
  withChildItems,
  withModifications,
} from "../../Children";

const deleteById = (id: string, items: Item[]): Item[] => {
  return items
    .filter((it) => it.id != id)
    .map((it) => {
      let result = it;
      const children = childItemsOf(result);
      if (children) result = withChildItems(result, deleteById(id, children));
      const modifications = modificationsOf(result);
      if (modifications) {
        result = withModifications(result, deleteById(id, modifications));
      }
      return result;
    });
};

export default deleteById;
