import ItemType from "../ItemType";
import Item from "../Item";
import BooleanOperation from "../BooleanOperation";
import { v4 as randomUUID } from "uuid";
import { zeroPoint } from "@/lib/Point3D";

// How text sits on an organizer's top face: added on top, engraved into it,
// or flush with it as a separate body in another colour.
export enum TextStyle {
  RAISED = "raised",
  CUT = "cut",
  EMBEDDED = "embedded",
}

type TextItem = {
  type: ItemType.Text;
  text: string;
  // Raised height, or engraving / embedding depth.
  height: number;
  fontSize: number;
  style?: TextStyle;
  bold?: boolean;
  color?: string;
};

export const textStyleOf = (item: { style?: TextStyle; booleanOperation?: BooleanOperation }) =>
  item.style ?? (item.booleanOperation == BooleanOperation.UNION ? TextStyle.RAISED : TextStyle.CUT);

export const textItemOf = (): Item => {
  return {
    id: randomUUID(),
    type: ItemType.Text,
    name: "Text",
    text: "Text",
    height: 1,
    fontSize: 10,
    style: TextStyle.CUT,
    bold: false,
    translation: zeroPoint(),
    rotation: zeroPoint(),
    booleanOperation: BooleanOperation.CUT,
  };
};

export default TextItem;
