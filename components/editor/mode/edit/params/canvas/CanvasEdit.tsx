"use client";

import { Dictionary } from "@/app/dictionaries";
import React, { ChangeEvent, useCallback } from "react";
import EditField from "../../../EditField";
import { useModelDataContext } from "@/components/editor/ModelDataContext";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import EditorHistoryType from "@/components/editor/history/EditorHistoryType";
import Item from "@/lib/replicad/model/Item";
import ItemType from "@/lib/replicad/model/ItemType";
import Canvas, { CanvasParams } from "@/lib/replicad/model/item/canvas/Canvas";
import { maxHeightUnitsFor } from "@/lib/replicad/model/item/canvas/CanvasLayout";

type Props = {
  dictionary: Dictionary;
  item: Item & Canvas;
};

const CanvasEdit = ({ item }: Props) => {
  const { modelData, setModelData } = useModelDataContext();
  const params = item.params;

  const onParamsChange = useCallback(
    (newParams: CanvasParams) => {
      // Organizers inherit the grid size from the canvas.
      const items = item.items.map((it) =>
        it.type == ItemType.Gridfinity
          ? { ...it, params: { ...it.params, gridSize: newParams.gridSize } }
          : it
      );
      setModelData(
        forModelData(modelData).updateItem({ ...item, params: newParams, items }),
        EditorHistoryType.OBJ_UPDATED,
        item.id
      );
    },
    [item, modelData, setModelData]
  );

  const handleNumberChange = (name: keyof CanvasParams) => {
    return (event: ChangeEvent<HTMLInputElement>) => {
      const value = Number.parseFloat(event.target.value);
      if (Number.isNaN(value)) return;
      onParamsChange({ ...params, [name]: value });
    };
  };

  return (
    <>
      <EditField
        value={params.xCount}
        onChange={handleNumberChange("xCount")}
        label={"Cells X"}
        name={"canvasXCount"}
        numberRange={{ min: 1, max: 200, step: 1 }}
        tooltip="Number of grid cells across the drawer (left to right)"
      ></EditField>
      <EditField
        value={params.yCount}
        onChange={handleNumberChange("yCount")}
        label={"Cells Y"}
        name={"canvasYCount"}
        numberRange={{ min: 1, max: 200, step: 1 }}
        tooltip="Number of grid cells front to back"
      ></EditField>
      <EditField
        value={params.gridSize}
        onChange={handleNumberChange("gridSize")}
        label={"Grid size (mm)"}
        name={"canvasGridSize"}
        numberRange={{ min: 10, max: 200, step: 0.1 }}
        tooltip="Grid pitch shared by every organizer. Standard Gridfinity is 42 mm."
      ></EditField>
      <EditField
        value={params.depth}
        onChange={handleNumberChange("depth")}
        label={"Height (mm)"}
        name={"canvasDepth"}
        numberRange={{ min: 5, max: 1000, step: 0.5 }}
        tooltip="Usable height inside the drawer, measured from the top of the baseplate"
      ></EditField>
      <EditField
        value={params.drawerWidth ?? 0}
        onChange={handleNumberChange("drawerWidth")}
        label={"Drawer width (mm)"}
        name={"canvasDrawerWidth"}
        numberRange={{ min: 0, max: 5000, step: 0.1 }}
        tooltip="Inside width of the drawer; 0 if not known. The grid is centred in it."
      ></EditField>
      <EditField
        value={params.drawerLength ?? 0}
        onChange={handleNumberChange("drawerLength")}
        label={"Drawer length (mm)"}
        name={"canvasDrawerLength"}
        numberRange={{ min: 0, max: 5000, step: 0.1 }}
        tooltip="Inside front-to-back length of the drawer; 0 if not known."
      ></EditField>
      <p className="span-all text-xs opacity-70">
        Drawer area {(params.xCount * params.gridSize).toFixed(1)} ×{" "}
        {(params.yCount * params.gridSize).toFixed(1)} mm. Organizers up to{" "}
        {maxHeightUnitsFor(params, true)} height units (with lip) fit the
        depth.
      </p>
    </>
  );
};

export default CanvasEdit;
