"use client";

import ColorSwatches from "@/components/fields/ColorSwatches";
import FieldNote, { PanelNotes } from "@/components/fields/FieldNote";
import { DEFAULT_PART_COLOR } from "@/lib/data/FilamentColors";

import { Dictionary } from "@/app/dictionaries";
import CheckboxField from "@/components/fields/CheckboxField";
import SelectField from "@/components/fields/SelectField";
import GridfinityParams from "@/lib/replicad/model/item/gridfinity/GridfinityParams";
import React, { ChangeEvent, useCallback } from "react";
import EditField from "../../../EditField";
import { useModelDataContext } from "@/components/editor/ModelDataContext";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import Gridfinity, {
  organizerTopOf,
} from "@/lib/replicad/model/item/gridfinity/Gridfinity";
import EditorHistoryType from "@/components/editor/history/EditorHistoryType";
import Item from "@/lib/replicad/model/Item";
import ModelData from "@/lib/replicad/model/ModelData";
import ItemType from "@/lib/replicad/model/ItemType";
import { reconstructSplitCuts } from "@/lib/replicad/model/item/gridfinity/SplitCut";
import { SplitModification } from "@/lib/replicad/model/item/gridfinity/SplitModification";
import Drawer from "@/lib/replicad/model/item/drawer/Drawer";
import { maxHeightUnitsFor } from "@/lib/replicad/model/item/drawer/DrawerLayout";
import Point from "@/lib/data/Point";

type Props = {
  dictionary: Dictionary;
  item: Item & Gridfinity;
};

const HEIGHT_UNIT_MM = 7;

// Cutouts and shapes stay attached to the organizer's top surface when its
// top moves (height, Solid/Hollow, solid fill), so their depths don't change.
const keepChildrenOnTop = (
  data: ModelData,
  organizerId: string,
  oldParams: GridfinityParams,
  newParams: GridfinityParams
): ModelData => {
  const organizer = forModelData(data).findById(organizerId) as (Item & Gridfinity) | undefined;
  if (!organizer) return data;
  const dz = organizerTopOf({ ...organizer, params: newParams }) - organizerTopOf({ ...organizer, params: oldParams });
  if (Math.abs(dz) < 1e-9) return data;
  const items = (organizer.items ?? []).map((child) => {
    if (child.type == ItemType.Text) return child;
    const t = child.translation ?? { x: 0, y: 0, z: 0 };
    return { ...child, translation: { ...t, z: t.z + dz } };
  });
  return forModelData(data).updateItem({ ...organizer, items });
};

// An organizer keeps its front-left cell and grows toward +X / +Y, but its
// contents are placed from its centre; move them back by half the change so
// they keep their distance from the front-left corner.
const keepChildrenFromCorner = (
  data: ModelData,
  organizerId: string,
  oldParams: GridfinityParams,
  newParams: GridfinityParams
): ModelData => {
  const organizer = forModelData(data).findById(organizerId) as (Item & Gridfinity) | undefined;
  if (!organizer) return data;
  const dx = -((newParams.xSize - oldParams.xSize) * newParams.gridSize) / 2;
  const dy = -((newParams.ySize - oldParams.ySize) * newParams.gridSize) / 2;
  const items = (organizer.items ?? []).map((child) => {
    const t = child.translation ?? { x: 0, y: 0, z: 0 };
    return { ...child, translation: { ...t, x: t.x + dx, y: t.y + dy } };
  });
  return forModelData(data).updateItem({ ...organizer, items });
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
  let modelData = keepChildrenOnTop(data, organizerId, oldParams, newParams);
  if (
    oldParams.xSize != newParams.xSize ||
    oldParams.ySize != newParams.ySize
  ) {
    modelData = keepChildrenFromCorner(modelData, organizerId, oldParams, newParams);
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

  const drawer = (() => {
    const parentId = forModelData(modelData).findParentId(item.id);
    const parent = parentId ? forModelData(modelData).findById(parentId) : undefined;
    return parent?.type == ItemType.Drawer ? (parent as Item & Drawer) : undefined;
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

  // Heights are stored in Gridfinity units (7 mm each) but entered in mm.
  // Values below one unit are ignored while typing.
  const handleMmAsUnits = (name: "height" | "insideHeight") => {
    return (event: ChangeEvent<HTMLInputElement>) => {
      const mm = Number.parseFloat(event.target.value);
      if (!Number.isFinite(mm) || mm < HEIGHT_UNIT_MM) return;
      onParamsChange({ ...params, [name]: Math.round((mm / HEIGHT_UNIT_MM) * 1e6) / 1e6 });
    };
  };

  // Magnet and screw holes are entered as diameters, stored as radii.
  const handleDiameter = (name: "magnetRadius" | "screwRadius") => {
    return (event: ChangeEvent<HTMLInputElement>) => {
      const diameter = Number.parseFloat(event.target.value);
      if (!Number.isFinite(diameter) || diameter < 0) return;
      onParamsChange({ ...params, [name]: diameter / 2 });
    };
  };

  const mmOf = (units: number) => Math.round(units * HEIGHT_UNIT_MM * 100) / 100;
  const wholeUnits = (units: number) => Math.abs(units - Math.round(units)) < 1e-6;
  const notWholeUnitsText = `Not a multiple of ${HEIGHT_UNIT_MM} mm, so it won't stack evenly with standard bins.`;

  const handleCompartments = (name: "compartmentsX" | "compartmentsY") => {
    return (event: ChangeEvent<HTMLInputElement>) => {
      const value = Math.round(Number.parseFloat(event.target.value));
      if (!Number.isFinite(value) || value < 1 || value > 20) return;
      onParamsChange({ ...params, [name]: value });
    };
  };
  const hasCutouts = (item.items ?? []).some((it) => it.type == ItemType.Contour);

  const handleCheckboxChange = (name: string) => {
    return (event: ChangeEvent<HTMLInputElement>) => {
      const updatedParams = { ...params, [name]: event.target.checked };
      onParamsChange(updatedParams);
    };
  };

  return (
    <>
      <div style={{ gridColumn: "span 2" }}>
        <ColorSwatches
          id="organizer-color"
          value={params.color ?? DEFAULT_PART_COLOR}
          onChange={(color) => onParamsChange({ ...params, color })}
        ></ColorSwatches>
      </div>
      {drawer && (
        <PanelNotes>
          <FieldNote id="organizer-position">
            <p>
              Column {cell.x + 1}, row {cell.y + 1} of {drawer.params.xCount} × {drawer.params.yCount}. Drag it in the
              view or use the arrows to move it.
            </p>
            <p>Grid size {params.gridSize} mm, set on the drawer.</p>
          </FieldNote>
        </PanelNotes>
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
        value={mmOf(params.height)}
        onChange={handleMmAsUnits("height")}
        label={
          drawer
            ? `Height (mm, max ${maxHeightUnitsFor(drawer.params, params.includeLip != false) * HEIGHT_UNIT_MM})`
            : "Height (mm)"
        }
        name={"height"}
        numberRange={{ min: HEIGHT_UNIT_MM, max: 99999, step: 1 }}
        tooltip="Height of the bin without the stacking lip. Gridfinity heights come in 7 mm units; multiples of 7 mm stack evenly with standard bins."
        state={wholeUnits(params.height) ? undefined : "warning"}
        notes={
          !wholeUnits(params.height) && (
            <FieldNote kind="warning" id="height-units" title="Not a whole Gridfinity unit">
              {notWholeUnitsText}
            </FieldNote>
          )
        }
      ></EditField>
      <SelectField
        value={params.keepFull ? "solid" : "hollow"}
        label="Type"
        name="organizerType"
        options={[
          { value: "solid", label: "Solid – pockets cut for tools" },
          { value: "hollow", label: "Hollow – empty bin (traditional)" },
        ]}
        onChange={(event) =>
          onParamsChange(
            event.target.value == "hollow"
              ? { ...params, keepFull: false, insideHeight: 0 }
              : { ...params, keepFull: true }
          )
        }
        notes={
          !params.keepFull &&
          hasCutouts && (
            <FieldNote kind="warning" id="hollow-cutouts-note" title="Tool pockets won't be cut">
              This bin is hollow, so its tool pockets have no material to cut into. Choose Solid to pocket tools.
            </FieldNote>
          )
        }
      ></SelectField>
      {!params.keepFull && (
        <>
          <div className="flex flex-row gap-2">
            <EditField
              className="w-full"
              value={params.compartmentsX ?? 1}
              onChange={handleCompartments("compartmentsX")}
              label={"Compartments X"}
              name={"compartmentsX"}
              numberRange={{ min: 1, max: 20, step: 1 }}
              tooltip="Number of compartments along X; dividers are as thick as the walls."
            ></EditField>
            <EditField
              className="w-full"
              value={params.compartmentsY ?? 1}
              onChange={handleCompartments("compartmentsY")}
              label={"Compartments Y"}
              name={"compartmentsY"}
              numberRange={{ min: 1, max: 20, step: 1 }}
              tooltip="Number of compartments along Y; dividers are as thick as the walls."
            ></EditField>
          </div>
          {params.insideHeight > 0 && (
            <EditField
              value={mmOf(params.insideHeight)}
              onChange={handleMmAsUnits("insideHeight")}
              label={"Solid fill height (mm)"}
              name={"insideHeight"}
              numberRange={{ min: HEIGHT_UNIT_MM, max: 99999, step: 1 }}
              tooltip="Height of a solid part filling the bottom of the bin, in mm (7 mm per Gridfinity unit). Choose Solid and then Hollow again to remove it."
            ></EditField>
          )}
        </>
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
        label={"Wall Thickness (mm)"}
        name={"wallThickness"}
        numberRange={{ min: 0.00001, max: 99999, step: 0.01 }}
        tooltip="Also the thinnest the floor can get: pockets and finger pockets stop this far above the bottom."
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
            value={Math.round(params.magnetRadius * 2 * 1000) / 1000}
            onChange={handleDiameter("magnetRadius")}
            label={"Magnet Diameter (mm)"}
            name={"magnetRadius"}
            numberRange={{ min: 0, max: 99999, step: 0.01 }}
          ></EditField>
          <EditField
            className="w-full"
            value={params.magnetHeight}
            onChange={handleNumberChange("magnetHeight")}
            label={"Magnet Height (mm)"}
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
          value={Math.round(params.screwRadius * 2 * 1000) / 1000}
          onChange={handleDiameter("screwRadius")}
          label={"Screw Diameter (mm)"}
          name={"screwRadius"}
          numberRange={{ min: 0, max: 99999, step: 0.01 }}
        ></EditField>
      )}
      {!drawer && (
        <EditField
          value={params.gridSize}
          onChange={handleNumberChange("gridSize")}
          label={"Grid Size (mm)"}
          name={"gridSize"}
          numberRange={{ min: 0, max: 99999, step: 0.01 }}
        ></EditField>
      )}
    </>
  );
};

export default GridfinityEdit;
