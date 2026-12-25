import Gridfinity from "../model/item/gridfinity/Gridfinity";
import Primitive from "../model/item/Primitive";
import Contour from "../model/item/contour/Contour";
import ItemType from "../model/ItemType";
import gridfinityBox from "./Gridfinity";
import drawShadow from "./OutlineShadow";
import { drawPrimitive } from "./Primitives";
import ReplicadModelData from "./ReplicadModelData";
import { drawText, Shape3D } from "replicad";
import { TextStyle, textStyleOf } from "../model/item/TextItem";
import TextItem from "../model/item/TextItem";
import BooleanOperation from "../model/BooleanOperation";
import { drawCutout } from "./Cutout";

type DrawableItem = (Gridfinity | Contour | Primitive | TextItem) & {
  booleanOperation?: BooleanOperation;
};

const isPocket = (item: DrawableItem) =>
  item.booleanOperation == undefined || item.booleanOperation == BooleanOperation.CUT;

// The text's letters as a solid from z0 to z1, relative to the top face.
export const textSolidOf = (
  item: { text: string; fontSize: number; bold?: boolean },
  z0: number,
  z1: number
): Shape3D => {
  const letters = drawText(item.text || " ", {
    fontSize: item.fontSize,
    fontFamily: item.bold ? "bold" : "default",
  });
  return letters.sketchOnPlane("XY", z0).extrude(z1 - z0) as Shape3D;
};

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
      // What the editor shows: raised text above the top face, engraved or
      // embedded text below it.
      return textStyleOf(item) == TextStyle.RAISED
        ? textSolidOf(item, 0, item.height)
        : textSolidOf(item, -item.height, 0);
  }
};
