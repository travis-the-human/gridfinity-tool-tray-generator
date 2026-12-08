import { forModelData } from "../../ForModelData";
import Item from "../../Item";
import ModelData from "../../ModelData";
import { organizerOf } from "../../item/gridfinity/Gridfinity";

// Inside the canvas hierarchy the "root" of a cutout is its organizer.
const moveToRoot = (modelData: ModelData) => {
  return (item: Item) => {
    const organizer = organizerOf(modelData, item.id);
    if (!organizer || organizer.id == item.id) return modelData;
    return forModelData(modelData)
      .useChaining()
      .deleteById(item.id)
      .addItem(item, organizer.id)
      .getData();
  };
};

export default moveToRoot;
