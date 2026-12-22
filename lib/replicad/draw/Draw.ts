import Gridfinity from "../model/item/gridfinity/Gridfinity";
import Primitive from "../model/item/Primitive";
import Contour from "../model/item/contour/Contour";
import ItemType from "../model/ItemType";
import gridfinityBox from "./Gridfinity";
import drawShadow from "./OutlineShadow";
import { drawPrimitive } from "./Primitives";
import ReplicadModelData from "./ReplicadModelData";
import { drawText } from "replicad";
import TextItem from "../model/item/TextItem";
import BooleanOperation from "../model/BooleanOperation";
import { drawCutout } from "./Cutout";

type DrawableItem = (Gridfinity | Contour | Primitive | TextItem) & {
  booleanOperation?: BooleanOperation;
};

const isPocket = (item: DrawableItem) =>
  item.booleanOperation == undefined || item.booleanOperation == BooleanOperation.CUT;

export const drawItem = (item: DrawableItem): ReplicadModelData => {
  switch (item.type) {
    case ItemType.Gridfinity:
      return gridfinityBox(item.params);
    case ItemType.Contour:
      const { points, height, modifications, cutout, zones } = item;
      const hasShell = modifications && modifications.length > 0;
      if (cutout && !hasShell && isPocket(item)) {
        return drawCutout(points, height, cutout, zones);
      }
      return drawShadow(points, height, modifications);
    case ItemType.Primitive:
      return drawPrimitive(item.params);
    case ItemType.Text:
      return drawText(item.text, {
        fontSize: item.fontSize,
      })
        .sketchOnPlane("XY")
        .extrude(item.height)
        .translateZ(-item.height);
  }
};
