import { forModelData } from "../../ForModelData";
import Item from "../../Item";
import ModelData from "../../ModelData";
import { keptInPlace } from "./KeepPlace";

const moveToGroup = (modelData: ModelData) => {
  return (item: Item, group: Item) => {
    return forModelData(modelData)
      .useChaining()
      .deleteById(item.id)
      .addItem(keptInPlace(modelData, item, group.id), group.id)
      .getData();
  };
};

export default moveToGroup;
