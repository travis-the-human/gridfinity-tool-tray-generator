import { v4 as randomUUID } from "uuid";
import ItemType from "../../ItemType";
import SplitCut from "./SplitCut";
import { ItemModification } from "../Modification";

export type SplitModification = {
  type: ItemType.GridfinitySplit;
  cuts: SplitCut[];
  // Biscuits with a crush rib across each split line (default on).
  biscuits?: boolean;
};

export const emptySplitModification = (): ItemModification => {
  return {
    id: randomUUID(),
    name: "Split",
    type: ItemType.GridfinitySplit,
    cuts: [],
  };
};
