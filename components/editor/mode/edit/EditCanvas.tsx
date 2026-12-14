"use client";

import { Dictionary } from "@/app/dictionaries";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import React, { useCallback } from "react";
import CanvasItemList from "./CanvasItemList";
import EditorHistoryType from "../../history/EditorHistoryType";
import Item from "@/lib/replicad/model/Item";
import { useModelDataContext } from "../../ModelDataContext";
import CanvasSelection from "./CanvasSelection";
import SplitCutCanvasItem from "./modifications/SplitCutCanvasItem";
import FitCameraToCanvas from "../../scene/FitCameraToCanvas";
import { useActiveCanvas } from "../../ActiveCanvas";

type Props = {
  dictionary: Dictionary;
};

const EditCanvas = ({ dictionary }: Props) => {
  const { modelData, setModelData } = useModelDataContext();
  // Only the canvas being worked on is shown.
  const { canvas } = useActiveCanvas();

  const onItemChange = useCallback(
    (item: Item) => {
      setModelData(
        forModelData(modelData).updateItem(item),
        EditorHistoryType.OBJ_UPDATED
      );
    },
    [modelData, setModelData]
  );

  return (
    <>
      <CanvasSelection>
        <CanvasItemList
          dictionary={dictionary}
          items={canvas ? [canvas] : []}
          onItemChange={onItemChange}
        ></CanvasItemList>
      </CanvasSelection>
      <SplitCutCanvasItem></SplitCutCanvasItem>
      <FitCameraToCanvas></FitCameraToCanvas>
    </>
  );
};

export default EditCanvas;
