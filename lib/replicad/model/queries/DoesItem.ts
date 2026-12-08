import { forModelData } from "../ForModelData";
import Item from "../Item";
import { childItemsOf, modificationsOf } from "../Children";
import ModelData from "../ModelData";

const doesItemFor = (data: ModelData) => {
  return (itemId: string) => {
    return {
      haveSameParentsAs: (otherId?: string) => {
        if (otherId) {
          const parentId = forModelData(data).findParentId(itemId);
          const previousParentId = forModelData(data).findParentId(otherId);
          if (!parentId && !previousParentId) {
            return true; // Root elements
          }
          return parentId == previousParentId;
        }
        return false;
      },
      haveNestedSibling: (otherId?: string) => {
        const { findParentId, getById } = forModelData(data);
        const parentId = findParentId(itemId);
        if (parentId) {
          if (otherId) {
            const parent = getById(parentId);
            const sibling = forModelData({
              items: childItemsOf(parent) ?? [],
            }).findById(otherId);
            return !!sibling;
          } else {
            return false;
          }
        } else {
          // Root elements
          return true;
        }
      },
      hasChild: (otherId?: string): boolean => {
        const checkItems = (items: Item[]): boolean =>
          items.some(
            (it) =>
              it.id == otherId ||
              checkItems(childItemsOf(it) ?? []) ||
              checkItems(modificationsOf(it) ?? [])
          );
        const item = forModelData(data).findById(itemId);
        if (!item) return false;
        return (
          checkItems(childItemsOf(item) ?? []) ||
          checkItems(modificationsOf(item) ?? [])
        );
      },
    };
  };
};

export default doesItemFor;
