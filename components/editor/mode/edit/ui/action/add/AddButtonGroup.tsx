"use client";

import { Dictionary } from "@/app/dictionaries";
import React from "react";
import ActionGroup from "../../../../../ui/action/ActionGroup";
import AddContour from "./AddContour";
import AddGroup from "./AddGroup";
import AddPrimitive from "./AddPrimitive";
import Item from "@/lib/replicad/model/Item";
import AddText from "./AddText";
import AddOrganizer from "./AddOrganizer";

type Props = {
  dictionary: Dictionary;
  selectedItem?: Item;
};

const AddButtonGroup = ({ dictionary, selectedItem }: Props) => {
  return (
    <ActionGroup dictionary={dictionary} name={"Add"}>
      <AddOrganizer dictionary={dictionary}></AddOrganizer>
      <AddContour
        dictionary={dictionary}
        selectedItem={selectedItem}
      ></AddContour>
      <AddPrimitive
        dictionary={dictionary}
        selectedItem={selectedItem}
      ></AddPrimitive>
      <AddGroup dictionary={dictionary} selectedItem={selectedItem}></AddGroup>
      <AddText dictionary={dictionary} selectedItem={selectedItem}></AddText>
    </ActionGroup>
  );
};

export default AddButtonGroup;
