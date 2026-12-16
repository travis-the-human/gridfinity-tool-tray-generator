"use client";

import { Dictionary } from "@/app/dictionaries";
import React, { ChangeEvent, useCallback } from "react";
import EditField from "../../../EditField";
import { useModelDataContext } from "@/components/editor/ModelDataContext";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import EditorHistoryType from "@/components/editor/history/EditorHistoryType";
import Item from "@/lib/replicad/model/Item";
import ItemType from "@/lib/replicad/model/ItemType";
import Drawer, { DrawerParams } from "@/lib/replicad/model/item/drawer/Drawer";
import { maxHeightUnitsFor } from "@/lib/replicad/model/item/drawer/DrawerLayout";
import { cellsFittingDrawer } from "@/lib/replicad/model/item/drawer/Drawer";

type Props = {
  dictionary: Dictionary;
  item: Item & Drawer;
};

const DrawerEdit = ({ item }: Props) => {
  const { modelData, setModelData } = useModelDataContext();
  const params = item.params;

  const onParamsChange = useCallback(
    (newParams: DrawerParams) => {
      // Organizers inherit the grid size from the drawer.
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

  const handleNumberChange = (name: keyof DrawerParams) => {
    return (event: ChangeEvent<HTMLInputElement>) => {
      const value = Number.parseFloat(event.target.value);
      if (Number.isNaN(value)) return;
      onParamsChange({ ...params, [name]: value });
    };
  };

  const fill = cellsFittingDrawer(params);

  return (
    <>
      <EditField
        value={params.xCount}
        onChange={handleNumberChange("xCount")}
        label={"Cells X"}
        name={"drawerXCount"}
        numberRange={{ min: 1, max: 200, step: 1 }}
        tooltip="Number of grid cells across the drawer (left to right)"
      ></EditField>
      <EditField
        value={params.yCount}
        onChange={handleNumberChange("yCount")}
        label={"Cells Y"}
        name={"drawerYCount"}
        numberRange={{ min: 1, max: 200, step: 1 }}
        tooltip="Number of grid cells front to back"
      ></EditField>
      <EditField
        value={params.gridSize}
        onChange={handleNumberChange("gridSize")}
        label={"Grid size (mm)"}
        name={"drawerGridSize"}
        numberRange={{ min: 10, max: 200, step: 0.1 }}
        tooltip="Grid pitch shared by every organizer. Standard Gridfinity is 42 mm."
      ></EditField>
      <EditField
        value={params.depth}
        onChange={handleNumberChange("depth")}
        label={"Height (mm)"}
        name={"drawerDepth"}
        numberRange={{ min: 5, max: 1000, step: 0.5 }}
        tooltip="Usable height inside the drawer, measured from the top of the baseplate"
      ></EditField>
      <EditField
        value={params.drawerWidth ?? 0}
        onChange={handleNumberChange("drawerWidth")}
        label={"Drawer width (mm)"}
        name={"drawerWidth"}
        numberRange={{ min: 0, max: 5000, step: 0.1 }}
        tooltip="Inside width of the drawer; 0 if not known. The grid is centred in it."
      ></EditField>
      <EditField
        value={params.drawerLength ?? 0}
        onChange={handleNumberChange("drawerLength")}
        label={"Drawer length (mm)"}
        name={"drawerLength"}
        numberRange={{ min: 0, max: 5000, step: 0.1 }}
        tooltip="Inside front-to-back length of the drawer; 0 if not known."
      ></EditField>
      <div className="span-all flex flex-row items-center gap-2 text-xs">
        <button
          id="fill-drawer-with-cells"
          type="button"
          className="px-2 py-1 rounded-md border border-black dark:border-white disabled:opacity-40"
          disabled={!fill}
          onClick={() => fill && onParamsChange({ ...params, xCount: fill.x, yCount: fill.y })}
        >
          Fill drawer with cells
        </button>
        <span className="opacity-70">
          {fill
            ? `As many ${params.gridSize} mm cells as fit: ${fill.x} × ${fill.y}.`
            : "Enter the drawer width and length to fill it with cells."}
        </span>
      </div>
      <p className="span-all text-xs opacity-70">
        Grid area {(params.xCount * params.gridSize).toFixed(1)} ×{" "}
        {(params.yCount * params.gridSize).toFixed(1)} mm. Organizers up to{" "}
        {maxHeightUnitsFor(params, true) * 7} mm tall (
        {maxHeightUnitsFor(params, true)} Gridfinity units, plus the lip) fit
        the depth.
      </p>
    </>
  );
};

export default DrawerEdit;
