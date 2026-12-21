"use client";

import { Dictionary } from "@/app/dictionaries";
import { useEditorContext } from "@/components/editor/EditorContext";
import EditorHistoryType from "@/components/editor/history/EditorHistoryType";
import { useModelDataContext } from "@/components/editor/ModelDataContext";
import Item from "@/lib/replicad/model/Item";
import ItemType from "@/lib/replicad/model/ItemType";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import React from "react";
import getItemTypeIconFor from "../../icon/itemType/Icons";
import ActionButton from "../../../../../ui/action/ActionButton";
import Drawer from "@/lib/replicad/model/item/drawer/Drawer";
import { gridfinityItemOf } from "@/lib/replicad/model/item/gridfinity/Gridfinity";
import { defaultGridfinityParams } from "@/lib/replicad/model/item/gridfinity/GridfinityParams";
import {
  findFreeCell,
  maxHeightUnitsFor,
  organizersOf,
} from "@/lib/replicad/model/item/drawer/DrawerLayout";
import { useErrorModal } from "@/components/error/ErrorContext";

type Props = {
  dictionary: Dictionary;
  drawer?: Item & Drawer;
  // A hollow bin without cutouts (a traditional Gridfinity bin).
  empty?: boolean;
};

const AddOrganizer = ({ dictionary, drawer, empty }: Props) => {
  const { modelData, setModelData } = useModelDataContext();
  const { setSelectedId } = useEditorContext();
  const { showError } = useErrorModal();

  const addOrganizer = () => {
    if (!drawer) return;
    const defaults = defaultGridfinityParams();
    const maxHeight = Math.max(1, maxHeightUnitsFor(drawer.params, true));
    // Try a 2 x 2 bin first, then smaller ones, so it fits what is left.
    const sizes = [
      [2, 2],
      [2, 1],
      [1, 2],
      [1, 1],
    ];
    for (const [xSize, ySize] of sizes) {
      const params = {
        ...defaults,
        xSize,
        ySize,
        height: Math.min(defaults.height, maxHeight),
        gridSize: drawer.params.gridSize,
        ...(empty ? { keepFull: false, insideHeight: 0 } : {}),
      };
      const cell = findFreeCell(drawer, params);
      if (cell) {
        const organizer = {
          ...gridfinityItemOf(params, [], cell),
          name: `${empty ? "Bin" : "Organizer"} ${organizersOf(drawer).length + 1}`,
        };
        setModelData(
          forModelData(modelData).addItem(organizer, drawer.id),
          EditorHistoryType.OBJ_ADDED,
          organizer.id
        );
        setSelectedId(organizer.id);
        return;
      }
    }
    showError(
      new Error("The drawer is full. Make it larger or resize an organizer.")
    );
  };

  return (
    <ActionButton
      dictionary={dictionary}
      id={empty ? "add-empty-bin-button" : "add-organizer-button"}
      onClick={addOrganizer}
      icon={getItemTypeIconFor(ItemType.Gridfinity)}
      label={empty ? "Add empty bin" : "Add organizer"}
      tooltip={
        empty
          ? "Add a hollow Gridfinity bin (no tool cutouts); you can split it into compartments"
          : "Add a solid organizer for tool cutouts"
      }
      disabled={!drawer}
    ></ActionButton>
  );
};

export default AddOrganizer;
