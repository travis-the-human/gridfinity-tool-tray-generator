import { forModelData } from "../../ForModelData";
import Item from "../../Item";
import { itemGroupOf } from "../../item/ItemGroup";
import ModelData from "../../ModelData";
import { keptInPlace } from "./KeepPlace";

const moveToNewGroup = (modelData: ModelData) => {
  return (item: Item, target: Item) => {
    const parentId = forModelData(modelData).findParentId(target.id);
    const group = itemGroupOf([parentId ? keptInPlace(modelData, item, parentId) : item, target]);
    return forModelData(modelData)
      .useChaining()
      .deleteById(item.id)
      .deleteById(target.id)
      .addItem(group, parentId)
      .getData();
  };
};

export default moveToNewGroup;
