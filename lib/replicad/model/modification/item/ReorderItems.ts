import { reorder } from "@/lib/utils/Arrays";
import { forModelData } from "../../ForModelData";
import { childItemsOf, withChildItems } from "../../Children";
import ModelData from "../../ModelData";

const reorderItems = (data: ModelData) => {
  return (
    sourceIndex: number,
    endIndex: number,
    groupId?: string
  ): ModelData => {
    const reorderGroup = (groupId: string): ModelData => {
      const { getById, updateItem } = forModelData(data);
      const groupItem = getById(groupId);
      const children = groupItem ? childItemsOf(groupItem) : undefined;
      if (!groupItem || !children) {
        throw new Error("Group not found with Id: " + groupId);
      }
      return updateItem(
        withChildItems(groupItem, reorder(children, sourceIndex, endIndex))
      );
    };
    
    if (groupId) {
      return reorderGroup(groupId);
    } else {
      return {
        ...data,
        items: reorder(data.items, sourceIndex, endIndex),
      };
    }
  };
};

export default reorderItems;
