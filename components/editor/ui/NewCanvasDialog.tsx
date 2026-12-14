"use client";

import React, { FormEvent, useEffect, useMemo, useState } from "react";
import { useEditorContext } from "../EditorContext";
import { useModelDataContext } from "../ModelDataContext";
import { useModelContext } from "../ModelContext";
import EditorHistoryType from "../history/EditorHistoryType";
import { canvasItemOf } from "@/lib/replicad/model/item/canvas/Canvas";
import { baseplateItemOf } from "@/lib/replicad/model/item/baseplate/Baseplate";
import { canvasesOf } from "../ActiveCanvas";

type Fields = {
  name: string;
  drawerWidth: string;
  drawerLength: string;
  xCount: string;
  yCount: string;
  gridSize: string;
  depth: string;
  baseplate: boolean;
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
});

const fieldClass =
  "w-full px-2 py-1 rounded-md border border-black/40 dark:border-white/40 bg-white dark:bg-black text-sm";

// Asks for the size of a new canvas. Shown when a new project opens (it has
// no canvas yet) and when another canvas is added.
const NewCanvasDialog = () => {
  const { modelData, setModelData } = useModelDataContext();
  const { loading } = useModelContext();
  const {
    newCanvasDialogOpen,
    setNewCanvasDialogOpen,
    setActiveCanvasId,
    setSelectedId,
    setInputFieldFocused,
  } = useEditorContext();
  const canvasCount = canvasesOf(modelData).length;
  const [fields, setFields] = useState<Fields>(initialFields(canvasCount));
  // Cell counts follow the drawer size until the user types them.
  const [countsEdited, setCountsEdited] = useState(false);

  const open = !loading && (newCanvasDialogOpen || canvasCount == 0);

  useEffect(() => {
    if (open) {
      setFields(initialFields(canvasCount));
      setCountsEdited(false);
    }
    setInputFieldFocused(open);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const values = useMemo(() => {
    const gridSize = numberOf(fields.gridSize);
    const drawerWidth = numberOf(fields.drawerWidth);
    const drawerLength = numberOf(fields.drawerLength);
    return {
      gridSize,
      drawerWidth,
      drawerLength,
      xCount: Math.floor(numberOf(fields.xCount)),
      yCount: Math.floor(numberOf(fields.yCount)),
      depth: numberOf(fields.depth),
    };
  }, [fields]);

  const update = (name: keyof Fields) => (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = name == "baseplate" ? event.target.checked : event.target.value;
    setFields((current) => {
      const next = { ...current, [name]: value } as Fields;
      const sizeField = ["drawerWidth", "drawerLength", "gridSize"].includes(name);
      if (sizeField && !countsEdited) {
        const grid = numberOf(next.gridSize);
        const width = numberOf(next.drawerWidth);
        const length = numberOf(next.drawerLength);
        if (grid > 0 && width >= grid) next.xCount = `${Math.floor(width / grid + 1e-9)}`;
        if (grid > 0 && length >= grid) next.yCount = `${Math.floor(length / grid + 1e-9)}`;
      }
      return next;
    });
    if (name == "xCount" || name == "yCount") setCountsEdited(true);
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
    const canvas = canvasItemOf(
      {
        xCount: values.xCount,
        yCount: values.yCount,
        gridSize: values.gridSize,
        depth: values.depth,
        drawerWidth: values.drawerWidth || 0,
        drawerLength: values.drawerLength || 0,
      },
      fields.baseplate ? [baseplateItemOf()] : [],
      fields.name.trim() || `Drawer ${canvasCount + 1}`
    );
    setModelData(
      { ...modelData, items: [...modelData.items, canvas] },
      EditorHistoryType.OBJ_ADDED,
      canvas.id
    );
    setActiveCanvasId(canvas.id);
    setSelectedId(canvas.id);
    setNewCanvasDialogOpen(false);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <form
        id="new-canvas-dialog"
        onSubmit={onSubmit}
        className="bg-white dark:bg-black rounded-lg shadow-lg p-5 w-[34rem] max-w-[95vw] flex flex-col gap-3 text-sm"
      >
        <h2 className="text-lg">What are the dimensions of your canvas?</h2>
        <p className="opacity-70">
          The canvas is the drawer or toolbox your organizers go in. Enter its
          inside size to fill in the grid, or set the cells directly.
        </p>
        <label className="flex flex-col gap-1">
          Name
          <input id="canvas-name" className={fieldClass} value={fields.name} onChange={update("name")} />
        </label>
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-1">Drawer inside size (optional)</legend>
          <div className="flex flex-row gap-2 items-center">
            <input id="canvas-drawer-width" className={fieldClass} inputMode="decimal" placeholder="Width (mm)" value={fields.drawerWidth} onChange={update("drawerWidth")} />
            <span>×</span>
            <input id="canvas-drawer-length" className={fieldClass} inputMode="decimal" placeholder="Length (mm)" value={fields.drawerLength} onChange={update("drawerLength")} />
            <span>mm</span>
          </div>
        </fieldset>
        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1">
            Cells along X
            <input id="canvas-x-count" className={fieldClass} inputMode="numeric" value={fields.xCount} onChange={update("xCount")} />
          </label>
          <label className="flex flex-col gap-1">
            Cells along Y
            <input id="canvas-y-count" className={fieldClass} inputMode="numeric" value={fields.yCount} onChange={update("yCount")} />
          </label>
          <label className="flex flex-col gap-1">
            Grid size (mm)
            <input id="canvas-grid-size" className={fieldClass} inputMode="decimal" value={fields.gridSize} onChange={update("gridSize")} />
          </label>
          <label className="flex flex-col gap-1">
            Height (mm)
            <input id="canvas-depth" className={fieldClass} inputMode="decimal" value={fields.depth} onChange={update("depth")} />
          </label>
        </div>
        <label className="flex flex-row gap-2 items-center">
          <input id="canvas-baseplate" type="checkbox" checked={fields.baseplate} onChange={update("baseplate")} />
          Add a baseplate for the whole canvas
        </label>
        <p id="canvas-summary" className={tooSmall ? "text-red" : "opacity-70"}>
          Grid {gridWidth.toFixed(1)} × {gridLength.toFixed(1)} mm
          {values.drawerWidth > 0 && values.drawerLength > 0 && !tooSmall
            ? `, leaving ${((values.drawerWidth - gridWidth) / 2).toFixed(1)} × ${((values.drawerLength - gridLength) / 2).toFixed(1)} mm at each side.`
            : "."}
          {tooSmall && " The grid is larger than the drawer."} Height is the
          usable depth above the drawer floor.
        </p>
        <div className="flex flex-row gap-2 justify-end">
          {canvasCount > 0 ? (
            <button
              type="button"
              className="px-3 py-1 rounded-md border border-black dark:border-white"
              onClick={() => setNewCanvasDialogOpen(false)}
            >
              Cancel
            </button>
          ) : (
            <a href="/projects" className="px-3 py-1 rounded-md border border-black dark:border-white">
              Back to projects
            </a>
          )}
          <button
            id="create-canvas-button"
            type="submit"
            disabled={!valid}
            className="px-3 py-1 rounded-md bg-black text-white dark:bg-white dark:text-black disabled:opacity-40"
          >
            Create canvas
          </button>
        </div>
      </form>
    </div>
  );
};

export default NewCanvasDialog;
