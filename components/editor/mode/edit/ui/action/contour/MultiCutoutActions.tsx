"use client";

import { Dictionary } from "@/app/dictionaries";
import React from "react";
import ActionGroup from "@/components/editor/ui/action/ActionGroup";
import { useEditorContext } from "@/components/editor/EditorContext";
import { useModelDataContext } from "@/components/editor/ModelDataContext";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import EditorHistoryType from "@/components/editor/history/EditorHistoryType";
import Item from "@/lib/replicad/model/Item";
import ItemType from "@/lib/replicad/model/ItemType";
import Contour from "@/lib/replicad/model/item/contour/Contour";
import Gridfinity from "@/lib/replicad/model/item/gridfinity/Gridfinity";
import {
  Bounds,
  EdgeSide,
  alignAllShiftsOf,
  distributeShiftsOf,
  pocketBoundsOf,
  shiftedCutout,
} from "@/lib/replicad/model/item/contour/CutoutPlacement";
import { useLengthUnit } from "@/lib/units/LengthUnit";

const smallButton =
  "px-2 py-0.5 rounded border border-black/40 dark:border-white/40 text-sm hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-40";

const SIDES: { side: EdgeSide; label: string; title: string }[] = [
  { side: "left", label: "←", title: "Line up the left edges (with the leftmost)" },
  { side: "right", label: "→", title: "Line up the right edges (with the rightmost)" },
  { side: "front", label: "↓", title: "Line up the front edges (with the frontmost)" },
  { side: "back", label: "↑", title: "Line up the back edges (with the backmost)" },
];

// Actions for several tool cutouts picked with Ctrl-click.
const MultiCutoutActions = ({ dictionary }: { dictionary: Dictionary }) => {
  const { selectedIds, setSelectedIds, setSelectedId, setNotice } = useEditorContext();
  const { modelData, setModelData } = useModelDataContext();
  const units = useLengthUnit();
  const { findById, findParentId } = forModelData(modelData);
  const items = selectedIds
    .map((id) => findById(id))
    .filter((it): it is Item & Contour => it?.type == ItemType.Contour);
  const parentId = items.length > 0 ? findParentId(items[0].id) : undefined;
  const parent = parentId ? findById(parentId) : undefined;
  const wall = parent?.type == ItemType.Gridfinity ? (parent as Item & Gridfinity).params.wallThickness : 1.2;
  const bounds = items.map((it) => pocketBoundsOf(it)).filter((it): it is Bounds => !!it);
  const usable = bounds.length == items.length;

  const applyShifts = (shifts: { x: number; y: number }[]) => {
    let data = modelData;
    items.forEach((item, index) => {
      const shift = shifts[index];
      if (shift.x != 0 || shift.y != 0) data = forModelData(data).updateItem(shiftedCutout(item, shift));
    });
    setModelData(data, EditorHistoryType.OBJ_UPDATED, items[0]?.id);
  };

  const align = (side: EdgeSide) => {
    if (!usable) return;
    applyShifts(alignAllShiftsOf(bounds, side));
  };

  const distribute = (axis: "x" | "y") => {
    if (!usable) return;
    const result = distributeShiftsOf(bounds, axis);
    if (!result) return;
    applyShifts(result.shifts);
    setNotice(
      result.gap < wall - 1e-6
        ? `Gaps are now ${units.toUnit(result.gap)} ${units.unit}, thinner than the wall thickness (${units.toUnit(wall)} ${units.unit}). Move the outer tool pockets apart for more room.`
        : `Gaps are now ${units.toUnit(result.gap)} ${units.unit}.`
    );
  };

  const duplicateAll = () => {
    let data = modelData;
    const ids: string[] = [];
    items.forEach((item) => {
      data = forModelData(data).duplicateItem(item, (it) => ids.push(it.id));
    });
    setModelData(data, EditorHistoryType.OBJ_ADDED, ids[0]);
    setSelectedIds(ids.length > 1 ? ids : []);
    setSelectedId(ids[ids.length - 1]);
  };

  const deleteAll = () => {
    let data = modelData;
    items.forEach((item) => (data = forModelData(data).deleteById(item.id)));
    setSelectedIds([]);
    setSelectedId(parentId);
    setModelData(data, EditorHistoryType.OBJ_DELETED, items[0]?.id);
  };

  return (
    <div id="multi-cutout-actions" className="flex flex-col gap-2 text-sm">
      <span className="opacity-70">{items.length} tool cutouts selected (Ctrl-click to add or remove).</span>
      <ActionGroup dictionary={dictionary} name="Align">
        <div className="flex flex-row gap-1">
          {SIDES.map((it) => (
            <button
              key={it.side}
              type="button"
              id={`multi-align-${it.side}`}
              className={smallButton}
              title={it.title}
              onClick={() => align(it.side)}
            >
              {it.label}
            </button>
          ))}
        </div>
      </ActionGroup>
      <ActionGroup dictionary={dictionary} name="Distribute evenly">
        <div className="flex flex-row gap-1">
          <button
            type="button"
            id="multi-distribute-x"
            className={smallButton}
            disabled={items.length < 3}
            title="Equal gaps left to right; the outermost two stay put"
            onClick={() => distribute("x")}
          >
            Across X
          </button>
          <button
            type="button"
            id="multi-distribute-y"
            className={smallButton}
            disabled={items.length < 3}
            title="Equal gaps front to back; the outermost two stay put"
            onClick={() => distribute("y")}
          >
            Along Y
          </button>
        </div>
        {items.length < 3 && <span className="text-xs opacity-70">Select 3 or more to distribute.</span>}
      </ActionGroup>
      <ActionGroup dictionary={dictionary} name="Selected">
        <div className="flex flex-row gap-1">
          <button type="button" id="multi-duplicate" className={smallButton} onClick={duplicateAll}>
            Duplicate
          </button>
          <button type="button" id="multi-delete" className={smallButton + " text-red"} onClick={deleteAll}>
            Delete
          </button>
        </div>
      </ActionGroup>
    </div>
  );
};

export default MultiCutoutActions;
