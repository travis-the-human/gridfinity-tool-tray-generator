"use client";

import { fromUnit, toUnit, useLengthUnit } from "@/lib/units/LengthUnit";
import UnitToggle from "@/components/fields/UnitToggle";

import React, { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useEditorContext } from "../EditorContext";
import { useModelDataContext } from "../ModelDataContext";
import { useModelContext } from "../ModelContext";
import EditorHistoryType from "../history/EditorHistoryType";
import { drawerItemOf } from "@/lib/replicad/model/item/drawer/Drawer";
import {
  baseplateItemOf,
  defaultBaseplateParams,
} from "@/lib/replicad/model/item/baseplate/Baseplate";
import { cellsFittingDrawer } from "@/lib/replicad/model/item/drawer/Drawer";
import { loadBed } from "../mode/edit/params/gridfinity/PrinterBedSplit";
import { drawersOf } from "../ActiveDrawer";
import { withBasePath } from "@/lib/utils/BasePath";

type Fields = {
  name: string;
  drawerWidth: string;
  drawerLength: string;
  xCount: string;
  yCount: string;
  gridSize: string;
  depth: string;
  baseplate: boolean;
  fillGap: boolean;
};

const numberOf = (value: string) => {
  const number = Number.parseFloat(value.replace(",", "."));
  return Number.isFinite(number) ? number : 0;
};

const initialFields = (index: number): Fields => ({
  name: index == 0 ? "Drawer 1" : `Drawer ${index + 1}`,
  drawerWidth: "",
  drawerLength: "",
  xCount: "6",
  yCount: "4",
  gridSize: "42",
  depth: "60",
  baseplate: false,
  fillGap: true,
});

const fieldClass =
  "w-full px-2 py-1 rounded-md border border-black/40 dark:border-white/40 bg-white dark:bg-black text-sm";

// Asks for the size of a new drawer. Shown when a new project opens (it has
// no drawer yet) and when another drawer is added.
const NewDrawerDialog = () => {
  const { modelData, setModelData } = useModelDataContext();
  const { loading } = useModelContext();
  const {
    newDrawerDialogOpen,
    setNewDrawerDialogOpen,
    setActiveDrawerId,
    setSelectedId,
    setInputFieldFocused,
  } = useEditorContext();
  const drawerCount = drawersOf(modelData).length;
  const [fields, setFields] = useState<Fields>(initialFields(drawerCount));
  // Cell counts follow the drawer size until the user types them.
  const [countsEdited, setCountsEdited] = useState(false);

  const open = !loading && (newDrawerDialogOpen || drawerCount == 0);

  useEffect(() => {
    if (open) {
      const initial = initialFields(drawerCount);
      setFields({ ...initial, depth: `${toUnit(Number.parseFloat(initial.depth), unitRef.current)}` });
      setCountsEdited(false);
    }
    setInputFieldFocused(open);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const length = useLengthUnit();
  const unitRef = useRef(length.unit);
  // Typed sizes follow the mm / in switch.
  useEffect(() => {
    const previous = unitRef.current;
    unitRef.current = length.unit;
    if (previous == length.unit) return;
    const convert = (text: string) => {
      const value = Number.parseFloat(text);
      if (!Number.isFinite(value)) return text;
      return `${toUnit(fromUnit(value, previous), length.unit)}`;
    };
    setFields((current) => ({
      ...current,
      drawerWidth: convert(current.drawerWidth),
      drawerLength: convert(current.drawerLength),
      depth: convert(current.depth),
    }));
  }, [length.unit]);

  const values = useMemo(() => {
    const gridSize = numberOf(fields.gridSize);
    const drawerWidth = fromUnit(numberOf(fields.drawerWidth), unitRef.current);
    const drawerLength = fromUnit(numberOf(fields.drawerLength), unitRef.current);
    return {
      gridSize,
      drawerWidth,
      drawerLength,
      xCount: Math.floor(numberOf(fields.xCount)),
      yCount: Math.floor(numberOf(fields.yCount)),
      depth: fromUnit(numberOf(fields.depth), unitRef.current),
    };
  }, [fields]);

  const update = (name: keyof Fields) => (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = name == "baseplate" || name == "fillGap" ? event.target.checked : event.target.value;
    setFields((current) => {
      const next = { ...current, [name]: value } as Fields;
      const sizeField = ["drawerWidth", "drawerLength", "gridSize"].includes(name);
      if (sizeField && !countsEdited) {
        const grid = numberOf(next.gridSize);
        const width = fromUnit(numberOf(next.drawerWidth), unitRef.current);
        const drawerLength = fromUnit(numberOf(next.drawerLength), unitRef.current);
        if (grid > 0 && width >= grid) next.xCount = `${Math.floor(width / grid + 1e-9)}`;
        if (grid > 0 && drawerLength >= grid) next.yCount = `${Math.floor(drawerLength / grid + 1e-9)}`;
      }
      return next;
    });
    if (name == "xCount" || name == "yCount") setCountsEdited(true);
  };

  const fill = cellsFittingDrawer(values);
  const fillWithCells = () => {
    if (!fill) return;
    setFields((current) => ({ ...current, xCount: `${fill.x}`, yCount: `${fill.y}` }));
    setCountsEdited(false);
  };

  const gridWidth = values.xCount * values.gridSize;
  const gridLength = values.yCount * values.gridSize;
  const tooSmall =
    (values.drawerWidth > 0 && values.drawerWidth < gridWidth) ||
    (values.drawerLength > 0 && values.drawerLength < gridLength);
  const valid =
    values.xCount >= 1 &&
    values.yCount >= 1 &&
    values.gridSize >= 10 &&
    values.depth >= 5 &&
    !tooSmall;

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!valid) return;
    const drawer = drawerItemOf(
      {
        xCount: values.xCount,
        yCount: values.yCount,
        gridSize: values.gridSize,
        depth: values.depth,
        drawerWidth: values.drawerWidth || 0,
        drawerLength: values.drawerLength || 0,
      },
      fields.baseplate
        ? [baseplateItemOf({ ...defaultBaseplateParams(), bed: loadBed(), fillDrawer: fields.fillGap })]
        : [],
      fields.name.trim() || `Drawer ${drawerCount + 1}`
    );
    setModelData(
      { ...modelData, items: [...modelData.items, drawer] },
      EditorHistoryType.OBJ_ADDED,
      drawer.id
    );
    setActiveDrawerId(drawer.id);
    setSelectedId(drawer.id);
    setNewDrawerDialogOpen(false);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <form
        id="new-drawer-dialog"
        onSubmit={onSubmit}
        className="bg-white dark:bg-black rounded-lg shadow-lg p-5 w-[34rem] max-w-[95vw] flex flex-col gap-3 text-sm"
      >
        <h2 className="text-lg">What are the dimensions of your drawer?</h2>
        <p className="opacity-70">
          The drawer (or toolbox tray) your organizers go in. Enter its inside
          size and fill it with grid cells, or set the cells directly.
        </p>
        <label className="flex flex-col gap-1">
          Name
          <input id="drawer-name" className={fieldClass} value={fields.name} onChange={update("name")} />
        </label>
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-1 flex flex-row items-center gap-2">
            Drawer inside size (optional) <UnitToggle></UnitToggle>
          </legend>
          <div className="flex flex-row gap-2 items-center">
            <input id="drawer-width" className={fieldClass} inputMode="decimal" placeholder={`Width (${length.unit})`} value={fields.drawerWidth} onChange={update("drawerWidth")} />
            <span>×</span>
            <input id="drawer-length" className={fieldClass} inputMode="decimal" placeholder={`Length (${length.unit})`} value={fields.drawerLength} onChange={update("drawerLength")} />
            <span>{length.unit}</span>
            <button
              id="drawer-fill-cells"
              type="button"
              disabled={!fill}
              onClick={fillWithCells}
              className="shrink-0 px-2 py-1 rounded-md border border-black dark:border-white disabled:opacity-40"
              title="Set the cells along X and Y to as many as fit in the drawer"
            >
              Fill with cells
            </button>
          </div>
        </fieldset>
        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1">
            Cells along X
            <input id="drawer-x-count" className={fieldClass} inputMode="numeric" value={fields.xCount} onChange={update("xCount")} />
          </label>
          <label className="flex flex-col gap-1">
            Cells along Y
            <input id="drawer-y-count" className={fieldClass} inputMode="numeric" value={fields.yCount} onChange={update("yCount")} />
          </label>
          <label className="flex flex-col gap-1">
            Grid size (mm)
            <input id="drawer-grid-size" className={fieldClass} inputMode="decimal" value={fields.gridSize} onChange={update("gridSize")} />
          </label>
          <label className="flex flex-col gap-1">
            Height ({length.unit})
            <input id="drawer-depth" className={fieldClass} inputMode="decimal" value={fields.depth} onChange={update("depth")} />
          </label>
        </div>
        <label className="flex flex-row gap-2 items-center">
          <input id="drawer-baseplate" type="checkbox" checked={fields.baseplate} onChange={update("baseplate")} />
          Add a baseplate for the whole drawer
        </label>
        {fields.baseplate && (
          <label className="flex flex-row gap-2 items-center ml-6">
            <input id="drawer-baseplate-fill" type="checkbox" checked={fields.fillGap} onChange={update("fillGap")} disabled={!(values.drawerWidth > 0 && values.drawerLength > 0)} />
            {values.drawerWidth > 0 && values.drawerLength > 0
              ? "Fill the gap between the grid and the drawer walls"
              : "Fill the gap to the drawer walls (enter the drawer size above)"}
          </label>
        )}
        <p id="drawer-summary" className={tooSmall ? "text-red" : "opacity-70"}>
          Grid {gridWidth.toFixed(1)} × {gridLength.toFixed(1)} mm
          {values.drawerWidth > 0 && values.drawerLength > 0 && !tooSmall
            ? `, leaving ${((values.drawerWidth - gridWidth) / 2).toFixed(1)} × ${((values.drawerLength - gridLength) / 2).toFixed(1)} mm at each side.`
            : "."}
          {tooSmall && " The grid is larger than the drawer."} Height is the
          usable depth above the drawer floor.
        </p>
        <div className="flex flex-row gap-2 justify-end">
          {drawerCount > 0 ? (
            <button
              type="button"
              className="px-3 py-1 rounded-md border border-black dark:border-white"
              onClick={() => setNewDrawerDialogOpen(false)}
            >
              Cancel
            </button>
          ) : (
            <a href={withBasePath("/projects")} className="px-3 py-1 rounded-md border border-black dark:border-white">
              Back to projects
            </a>
          )}
          <button
            id="create-drawer-button"
            type="submit"
            disabled={!valid}
            className="px-3 py-1 rounded-md bg-black text-white dark:bg-white dark:text-black disabled:opacity-40"
          >
            Create drawer
          </button>
        </div>
      </form>
    </div>
  );
};

export default NewDrawerDialog;
