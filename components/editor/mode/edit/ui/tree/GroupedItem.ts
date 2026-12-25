import Item from "@/lib/replicad/model/Item";

type GroupedItem = {
  item: Item;
  groupLevel: number;
  localIndex: number;
  collapsible?: boolean;
  collapsed?: boolean;
};

export default GroupedItem;
