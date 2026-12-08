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
import Canvas from "@/lib/replicad/model/item/canvas/Canvas";
import { gridfinityItemOf } from "@/lib/replicad/model/item/gridfinity/Gridfinity";
import { defaultGridfinityParams } from "@/lib/replicad/model/item/gridfinity/GridfinityParams";
import {
  findFreeCell,
  maxHeightUnitsFor,
  organizersOf,
} from "@/lib/replicad/model/item/canvas/CanvasLayout";
import { useErrorModal } from "@/components/error/ErrorContext";

type Props = {
  dictionary: Dictionary;
};

const AddOrganizer = ({ dictionary }: Props) => {
  const { modelData, setModelData } = useModelDataContext();
  const { setSelectedId } = useEditorContext();
  const { showError } = useErrorModal();

  const canvas = forModelData(modelData).findByType(ItemType.Canvas)[0] as
    | (Item & Canvas)
    | undefined;

  const addOrganizer = () => {
    if (!canvas) return;
    const defaults = defaultGridfinityParams();
    const maxHeight = Math.max(1, maxHeightUnitsFor(canvas.params, true));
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
        gridSize: canvas.params.gridSize,
      };
      const cell = findFreeCell(canvas, params);
      if (cell) {
        const organizer = {
          ...gridfinityItemOf(params, [], cell),
          name: `Organizer ${organizersOf(canvas).length + 1}`,
        };
        setModelData(
          forModelData(modelData).addItem(organizer, canvas.id),
          EditorHistoryType.OBJ_ADDED,
          organizer.id
        );
        setSelectedId(organizer.id);
        return;
      }
    }
    showError(
      new Error("The canvas is full. Make it larger or resize an organizer.")
    );
  };

  return (
    <ActionButton
      dictionary={dictionary}
      id={"add-organizer-button"}
      onClick={addOrganizer}
      icon={getItemTypeIconFor(ItemType.Gridfinity)}
      label="Organizer"
      tooltip="Add an organizer bin to the canvas"
      disabled={!canvas}
    ></ActionButton>
  );
};

export default AddOrganizer;
