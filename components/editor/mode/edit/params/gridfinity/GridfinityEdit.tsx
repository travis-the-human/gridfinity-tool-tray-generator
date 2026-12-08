"use client";

import { Dictionary } from "@/app/dictionaries";
import CheckboxField from "@/components/fields/CheckboxField";
import GridfinityParams from "@/lib/replicad/model/item/gridfinity/GridfinityParams";
import React, { ChangeEvent, useCallback } from "react";
import EditField from "../../../EditField";
import { useModelDataContext } from "@/components/editor/ModelDataContext";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import Gridfinity, {
  convertGridfinityHeightUnits,
} from "@/lib/replicad/model/item/gridfinity/Gridfinity";
import EditorHistoryType from "@/components/editor/history/EditorHistoryType";
import Item from "@/lib/replicad/model/Item";
import ModelData from "@/lib/replicad/model/ModelData";
import ItemType from "@/lib/replicad/model/ItemType";
import { reconstructSplitCuts } from "@/lib/replicad/model/item/gridfinity/SplitCut";
import { SplitModification } from "@/lib/replicad/model/item/gridfinity/SplitModification";
import Canvas from "@/lib/replicad/model/item/canvas/Canvas";
import { maxHeightUnitsFor } from "@/lib/replicad/model/item/canvas/CanvasLayout";
import Point from "@/lib/data/Point";

type Props = {
  dictionary: Dictionary;
  item: Item & Gridfinity;
};

const updateAlignedItems = (
  data: ModelData,
  oldParams: GridfinityParams,
  newParams: GridfinityParams
): ModelData => {
  const previousHeight = oldParams.height;
  const { findAlignedItems } = forModelData(data);
  const previouslyAlignedItems = findAlignedItems(
    convertGridfinityHeightUnits(previousHeight)
  );

  let result = data;
  previouslyAlignedItems.forEach((id) => {
    const { alignWithGridfinity, getById } = forModelData(result);
    const item = getById(id);
    result = alignWithGridfinity(item);
  });
  return result;
};

const updateSplitCuts = (
  data: ModelData,
  organizerId: string,
  newParams: GridfinityParams
): ModelData => {
  const gridfinity = forModelData(data).findById(organizerId) as
    | (Item & Gridfinity)
    | undefined;
  const split = gridfinity?.modifications?.find(
    (it) => it.type == ItemType.GridfinitySplit
  ) as Item & SplitModification;
  if (split) {
    const { updateItem } = forModelData(data);
    const newSplit: Item & SplitModification = {
      ...split,
      cuts: reconstructSplitCuts(newParams.xSize, newParams.ySize, split.cuts),
    };
    return updateItem(newSplit);
  } else {
    return data;
  }
};

const handleParamsChange = (
  data: ModelData,
  organizerId: string,
  oldParams: GridfinityParams,
  newParams: GridfinityParams
): ModelData => {
  const previousHeight = oldParams.height;
  let modelData = data;
  if (previousHeight != newParams.height) {
    modelData = updateAlignedItems(data, oldParams, newParams);
  }
  if (
    oldParams.xSize != newParams.xSize ||
    oldParams.ySize != newParams.ySize
  ) {
    modelData = updateSplitCuts(modelData, organizerId, newParams);
  }

  return modelData;
};

const GridfinityEdit = ({ dictionary, item }: Props) => {
  const { modelData, setModelData } = useModelDataContext();
  const params = item.params;

  const onParamsChange = useCallback(
    (newParams: GridfinityParams) => {
      const { updateItem } = forModelData(modelData);
      let updatedData = updateItem({
        ...item,
        params: newParams,
      });
      updatedData = handleParamsChange(updatedData, item.id, params, newParams);
      setModelData(updatedData, EditorHistoryType.OBJ_UPDATED, item.id);
    },
    [item, modelData, params, setModelData]
  );

  const canvas = (() => {
    const parentId = forModelData(modelData).findParentId(item.id);
    const parent = parentId ? forModelData(modelData).findById(parentId) : undefined;
    return parent?.type == ItemType.Canvas ? (parent as Item & Canvas) : undefined;
  })();
  const cell = item.cell ?? { x: 0, y: 0 };

  const handleCellChange = (axis: keyof Point) => {
    return (event: ChangeEvent<HTMLInputElement>) => {
      const value = Number.parseFloat(event.target.value);
      if (Number.isNaN(value)) return;
      setModelData(
        forModelData(modelData).updateItem({
          ...item,
          cell: { ...cell, [axis]: value },
        }),
        EditorHistoryType.OBJ_UPDATED,
        item.id
      );
    };
  };

  const handleNumberChange = (name: string) => {
    return (event: ChangeEvent<HTMLInputElement>) => {
      const value = Number.parseFloat(event.target.value);
      const updatedParams = { ...params, [name]: value };
      onParamsChange(updatedParams);
    };
  };

  const handleCheckboxChange = (name: string) => {
    return (event: ChangeEvent<HTMLInputElement>) => {
      const updatedParams = { ...params, [name]: event.target.checked };
      onParamsChange(updatedParams);
    };
  };

  return (
    <>
      {canvas && (
        <div className="flex flex-row gap-2">
          <EditField
            className="w-full"
            value={cell.x}
            onChange={handleCellChange("x")}
            label={"Position X (cell)"}
            name={"cellX"}
            numberRange={{ min: 0, max: canvas.params.xCount - 1, step: 1 }}
            tooltip="Grid column of the organizer's left edge on the canvas"
          ></EditField>
          <EditField
            className="w-full"
            value={cell.y}
            onChange={handleCellChange("y")}
            label={"Position Y (cell)"}
            name={"cellY"}
            numberRange={{ min: 0, max: canvas.params.yCount - 1, step: 1 }}
            tooltip="Grid row of the organizer's front edge on the canvas"
          ></EditField>
        </div>
      )}
      <div className="flex flex-row gap-2">
        <EditField
          className="w-full"
          value={params.xSize}
          onChange={handleNumberChange("xSize")}
          label={"Cells X"}
          name={"xSize"}
          numberRange={{ min: 1, max: 99999, step: 1 }}
        ></EditField>
        <EditField
          className="w-full"
          value={params.ySize}
          onChange={handleNumberChange("ySize")}
          label={"Cells Y"}
          name={"ySize"}
          numberRange={{ min: 1, max: 99999, step: 1 }}
        ></EditField>
      </div>
      <EditField
        value={params.height}
        onChange={handleNumberChange("height")}
        label={
          canvas
            ? `Height (units, max ${maxHeightUnitsFor(canvas.params, params.includeLip != false)})`
            : "Height (units)"
        }
        name={"height"}
        numberRange={{ min: 1, max: 99999, step: 1 }}
        tooltip="Standard Gridfinity height units of 7mm. Defines the height of the bin."
      ></EditField>
      <CheckboxField
        value={params.keepFull}
        onChange={handleCheckboxChange("keepFull")}
        label={"Keep Full"}
        name={"keepFull"}
      ></CheckboxField>
      {!params.keepFull && (
        <EditField
          value={params.insideHeight}
          onChange={handleNumberChange("insideHeight")}
          label={"Inside Height"}
          name={"insideHeight"}
          numberRange={{ min: 1, max: 99999, step: 1 }}
          tooltip="Standard Gridfinity height units of 7mm. Defines the inside height of the bin."
        ></EditField>
      )}
      <CheckboxField
        value={params.includeLip != undefined ? params.includeLip : true}
        onChange={handleCheckboxChange("includeLip")}
        label={"Include Lip"}
        name={"includeLip"}
      ></CheckboxField>
      <EditField
        value={params.wallThickness}
        onChange={handleNumberChange("wallThickness")}
        label={"Wall Thickness"}
        name={"wallThickness"}
        numberRange={{ min: 0.00001, max: 99999, step: 0.01 }}
      ></EditField>
      <CheckboxField
        value={params.withMagnet}
        onChange={handleCheckboxChange("withMagnet")}
        label={"With Magnet"}
        name={"withMagnet"}
      ></CheckboxField>
      {params.withMagnet && (
        <div className="flex flex-row gap-2">
          <EditField
            className="w-full"
            value={params.magnetRadius}
            onChange={handleNumberChange("magnetRadius")}
            label={"Magnet Radius"}
            name={"magnetRadius"}
            numberRange={{ min: 0, max: 99999, step: 0.01 }}
          ></EditField>
          <EditField
            className="w-full"
            value={params.magnetHeight}
            onChange={handleNumberChange("magnetHeight")}
            label={"Magnet Height"}
            name={"magnetHeight"}
            numberRange={{ min: 0, max: 99999, step: 0.01 }}
          ></EditField>
        </div>
      )}
      <CheckboxField
        value={params.withScrew}
        onChange={handleCheckboxChange("withScrew")}
        label={"With Screw"}
        name={"withScrew"}
      ></CheckboxField>
      {params.withScrew && (
        <EditField
          value={params.screwRadius}
          onChange={handleNumberChange("screwRadius")}
          label={"Screw Radius"}
          name={"screwRadius"}
          numberRange={{ min: 0, max: 99999, step: 0.01 }}
        ></EditField>
      )}
      {canvas ? (
        <p className="text-xs opacity-70 self-center">
          Grid size {params.gridSize} mm, set on the canvas.
        </p>
      ) : (
        <EditField
          value={params.gridSize}
          onChange={handleNumberChange("gridSize")}
          label={"Grid Size"}
          name={"gridSize"}
          numberRange={{ min: 0, max: 99999, step: 0.01 }}
        ></EditField>
      )}
    </>
  );
};

export default GridfinityEdit;
