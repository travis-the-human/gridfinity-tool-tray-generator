import { forModelData } from "../ForModelData";
import Item from "../Item";
import ItemType from "../ItemType";
import ModelData from "../ModelData";
import doesItemFor from "./DoesItem";
import _findAlignedItems from "./FindAlignedItems";
import findById from "./FindById";
import findByType from "./FindByType";
import findParentGroupId, { findModificationOwnerId } from "./FindParentId";
import { isContainer } from "../Children";
import _parentTotalHeight from "./ParentTotalHeight";

const queriesFor = (data: ModelData) => {
  return {
    getById: (id: string): Item => {
      const result = findById(data, id);
      if (!result) {
        throw new Error("Item not found with id: " + id);
      }
      return result;
    },
    findById: (id?: string): Item | undefined => {
      return findById(data, id);
    },
    findParentId: (id: string): string | undefined => {
      return findParentGroupId(data, id);
    },
    findByType: (type: ItemType): Item[] => {
      return findByType(data, type);
    },
    doesItem: doesItemFor(data),
    findModificationOwnerId: (id: string): string | undefined => {
      return findModificationOwnerId(data, id);
    },
    // New items go into the selected group or organizer, next to the
    // selected item, or into the first organizer. Never directly into the
    // drawer, which only holds organizers.
    getParentIdForObjectCreation: (selectedItem?: Item): string | undefined => {
      const firstOrganizer = () =>
        findByType(data, ItemType.Gridfinity)[0]?.id;
      if (!selectedItem) return firstOrganizer();
      if (selectedItem.type == ItemType.Drawer) {
        // The first organizer on that drawer.
        return selectedItem.items.find((it) => it.type == ItemType.Gridfinity)?.id;
      }
      if (isContainer(selectedItem)) return selectedItem.id;
      const ownerId = findModificationOwnerId(data, selectedItem.id);
      const parentId = findParentGroupId(data, ownerId ?? selectedItem.id);
      const parent = parentId ? findById(data, parentId) : undefined;
      if (!parent || parent.type == ItemType.Drawer) return firstOrganizer();
      return parentId;
    },
    findAlignedItems: _findAlignedItems(data),
    parentTotalHeight: _parentTotalHeight(data),
  };
};

export default queriesFor;
