import { v4 as randomUUID } from "uuid";
import Item from "../../Item";
import ItemType from "../../ItemType";
import ModelData from "../../ModelData";
import { forModelData } from "../../ForModelData";
import {
  childItemsOf,
  modificationsOf,
  withChildItems,
  withModifications,
} from "../../Children";
import { findFreeCell, nextOrganizerName } from "../../item/drawer/DrawerLayout";
import Drawer from "../../item/drawer/Drawer";

const duplicateFor = (item: Item): Item => {
  let result: Item = { ...item, id: randomUUID() };
  const children = childItemsOf(result);
  if (children) result = withChildItems(result, children.map(duplicateFor));
  const modifications = modificationsOf(result);
  if (modifications) {
    result = withModifications(result, modifications.map(duplicateFor));
  }
  return result;
};

const duplicateItemFor = (data: ModelData) => {
  return (item: Item, onNewItem?: (item: Item) => void): ModelData => {
    let duplicate = duplicateFor(item);
    if (duplicate.type == ItemType.Drawer) {
      duplicate = { ...duplicate, name: `${item.name} copy` };
    }
    const { addItem, findParentId, findById } = forModelData(data);
    const parentId = findParentId(item.id);
    if (duplicate.type == ItemType.Gridfinity && parentId) {
      // A copied organizer goes to the next free spot on the drawer.
      const drawer = findById(parentId) as Item & Drawer;
      if (drawer?.type == ItemType.Drawer) {
        const cell = findFreeCell(drawer, duplicate.params);
        duplicate = {
          ...duplicate,
          cell: cell ?? duplicate.cell,
          name: nextOrganizerName(drawer, !duplicate.params.keepFull),
        };
      }
    }
    if (onNewItem) {
      onNewItem(duplicate);
    }
    return addItem(duplicate, parentId);
  };
};

export default duplicateItemFor;
