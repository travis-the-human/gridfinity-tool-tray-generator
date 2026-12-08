import Item from "../Item";
import ModelData from "../ModelData";
import { childItemsOf, modificationsOf } from "../Children";

enum ParentSearchResult {
  FOUND,
  NOT_FOUND,
}

// Id of the container (group, organizer or canvas) holding the item.
const findParentGroupId = (data: ModelData, id: string): string | undefined => {
  const findParentId = (items: Item[]): string | ParentSearchResult => {
    for (const item of items) {
      if (item.id == id) {
        return ParentSearchResult.FOUND;
      }
      const children = childItemsOf(item);
      if (children) {
        const result = findParentId(children);
        if (result == ParentSearchResult.NOT_FOUND) {
          continue;
        }
        if (result == ParentSearchResult.FOUND) {
          return item.id;
        } else {
          return result as string;
        }
      }
    }
    return ParentSearchResult.NOT_FOUND;
  };
  const parentId = findParentId(data.items);
  if (parentId && typeof parentId == "string") return parentId as string;
};

// Id of the item a modification (split, shell) belongs to.
export const findModificationOwnerId = (
  data: ModelData,
  id: string
): string | undefined => {
  const search = (items: Item[]): string | undefined => {
    for (const item of items) {
      const modifications = modificationsOf(item);
      if (modifications?.some((it) => it.id == id)) return item.id;
      const children = childItemsOf(item);
      const found = children ? search(children) : undefined;
      if (found) return found;
    }
  };
  return search(data.items);
};

export default findParentGroupId;
