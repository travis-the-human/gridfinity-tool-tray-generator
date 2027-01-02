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
import { useLengthUnit } from "@/lib/units/LengthUnit";
import UnitToggle from "@/components/fields/UnitToggle";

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
  const length = useLengthUnit();
  const handleLengthChange = (name: keyof DrawerParams) => {
    return (event: ChangeEvent<HTMLInputElement>) => {
      const value = Number.parseFloat(event.target.value);
      if (Number.isNaN(value)) return;
      onParamsChange({ ...params, [name]: length.fromUnit(value) });
    };
  };

  return (
    <>
      <div className="field">
        <span className="field-label">Drawer sizes in</span>
        <div className="flex flex-col items-start gap-0.5">
          <UnitToggle></UnitToggle>
          <span className="muted text-xs">(the grid stays in mm)</span>
        </div>
      </div>
      <EditField
        value={length.toUnit(params.drawerLength ?? 0)}
        onChange={handleLengthChange("drawerLength")}
        label={`Drawer length (${length.unit})`}
        name={"drawerLength"}
        numberRange={{ min: 0, max: 5000, step: length.step(0.1) }}
        tooltip="Inside front-to-back length of the drawer; 0 if not known."
      ></EditField>
      <EditField
        value={length.toUnit(params.drawerWidth ?? 0)}
        onChange={handleLengthChange("drawerWidth")}
        label={`Drawer width (${length.unit})`}
        name={"drawerWidth"}
        numberRange={{ min: 0, max: 5000, step: length.step(0.1) }}
        tooltip="Inside width of the drawer; 0 if not known. The grid is centred in it."
      ></EditField>
      <EditField
        value={length.toUnit(params.depth)}
        onChange={handleLengthChange("depth")}
        label={`Height (${length.unit})`}
        name={"drawerDepth"}
        numberRange={{ min: 0, max: 1000, step: length.step(0.5) }}
        tooltip="Usable height inside the drawer, measured from the top of the baseplate"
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
      <div className="field">
        <span></span>
        <div className="flex flex-col items-start gap-0.5">
          <button
            id="fill-drawer-with-cells"
            type="button"
            className="btn btn-small"
            disabled={!fill}
            onClick={() => fill && onParamsChange({ ...params, xCount: fill.x, yCount: fill.y })}
          >
            Fill drawer with cells
          </button>
          <span className="muted text-xs">
            {fill
              ? `As many ${params.gridSize} mm cells as fit: ${fill.x} × ${fill.y}.`
              : "Enter the drawer width and length to fill it with cells."}
          </span>
        </div>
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
