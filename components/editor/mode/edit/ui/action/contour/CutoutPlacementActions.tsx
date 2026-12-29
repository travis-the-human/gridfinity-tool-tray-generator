"use client";

import { Dictionary } from "@/app/dictionaries";
import React, { useEffect, useState } from "react";
import Item from "@/lib/replicad/model/Item";
import Contour from "@/lib/replicad/model/item/contour/Contour";
import ItemType from "@/lib/replicad/model/ItemType";
import Gridfinity from "@/lib/replicad/model/item/gridfinity/Gridfinity";
import { useModelDataContext } from "@/components/editor/ModelDataContext";
import { useEditorContext } from "@/components/editor/EditorContext";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import EditorHistoryType from "@/components/editor/history/EditorHistoryType";
import {
  EdgeSide,
  edgeAlignShiftOf,
  insideBoundsOf,
  pocketBoundsOf,
  shiftedCutout,
} from "@/lib/replicad/model/item/contour/CutoutPlacement";
import { useLengthUnit } from "@/lib/units/LengthUnit";

type Props = {
  dictionary: Dictionary;
  item: Item & Contour;
};

const smallButton =
  "px-2 py-0.5 rounded border border-black/40 dark:border-white/40 text-sm hover:bg-black/10 dark:hover:bg-white/10";

const SIDES: { side: EdgeSide; label: string; title: string }[] = [
  { side: "left", label: "←", title: "Left (−X)" },
  { side: "right", label: "→", title: "Right (+X)" },
  { side: "front", label: "↓", title: "Front (−Y)" },
  { side: "back", label: "↑", title: "Back (+Y)" },
];

// Align with organizer edge, Align with cutout and Offset cutout, shown in a
// tool cutout's Actions.
const CutoutPlacementActions = ({ item }: Props) => {
  const { modelData, setModelData } = useModelDataContext();
  const { setCutoutPick } = useEditorContext();
  const units = useLengthUnit();
  const parentId = forModelData(modelData).findParentId(item.id);
  const parent = parentId ? forModelData(modelData).findById(parentId) : undefined;
  const organizer = parent?.type == ItemType.Gridfinity ? (parent as Item & Gridfinity) : undefined;
  const wall = organizer?.params.wallThickness ?? 1.2;
  const [gap, setGap] = useState<number>(wall);
  useEffect(() => setGap((current) => Math.max(current, wall)), [wall]);
  if (!organizer) return null;

  const siblings = (organizer.items ?? []).filter((it) => it.type == ItemType.Contour && it.id != item.id);

  const alignToEdge = (side: EdgeSide) => {
    const pocket = pocketBoundsOf(item);
    if (!pocket) return;
    const moved = shiftedCutout(item, edgeAlignShiftOf(pocket, insideBoundsOf(organizer.params), side));
    setModelData(forModelData(modelData).updateItem(moved), EditorHistoryType.OBJ_UPDATED, item.id);
  };

  return (
    <div id="cutout-placement-actions" className="flex flex-col gap-2 text-sm">
      <div className="flex flex-col gap-1">
        <span className="font-semibold">Align with organizer edge</span>
        <div className="flex flex-row gap-1">
          {SIDES.map((it) => (
            <button
              key={it.side}
              type="button"
              id={`align-edge-${it.side}`}
              className={smallButton}
              title={`Pocket against the ${it.title.toLowerCase()} wall`}
              onClick={() => alignToEdge(it.side)}
            >
              {it.label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <span className="font-semibold">Align with cutout</span>
        <div className="flex flex-row gap-1">
          <button
            type="button"
            id="align-cutout-x"
            className={smallButton}
            disabled={siblings.length == 0}
            title="Same X as the cutout you click next (one in front of the other)"
            onClick={() => setCutoutPick({ sourceId: item.id, mode: "align-x" })}
          >
            Same X
          </button>
          <button
            type="button"
            id="align-cutout-y"
            className={smallButton}
            disabled={siblings.length == 0}
            title="Same Y as the cutout you click next (side by side)"
            onClick={() => setCutoutPick({ sourceId: item.id, mode: "align-y" })}
          >
            Same Y
          </button>
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <span className="font-semibold">Offset cutout</span>
        <div className="flex flex-row items-center gap-1">
          <input
            id="offset-cutout-gap"
            type="number"
            className="w-20 px-1 border rounded bg-white dark:bg-black"
            step={units.step(0.5)}
            min={units.toUnit(wall)}
            value={units.toUnit(gap)}
            onChange={(event) => {
              const value = units.fromUnit(Number.parseFloat(event.target.value));
              if (Number.isFinite(value)) setGap(value);
            }}
            onBlur={() => setGap((current) => Math.max(current, wall))}
          />
          <span>{units.unit}</span>
          <button
            type="button"
            id="offset-cutout-pick"
            className={smallButton}
            disabled={siblings.length == 0}
            title="Then click the other cutout"
            onClick={() => {
              const value = Math.max(gap, wall);
              setGap(value);
              setCutoutPick({ sourceId: item.id, mode: "offset", gap: value });
            }}
          >
            Pick cutout…
          </button>
        </div>
        <span className="text-xs opacity-70">
          The wall left between the two pockets. At least the wall thickness, {units.toUnit(wall)} {units.unit}.
        </span>
      </div>
      {siblings.length == 0 && (
        <span className="text-xs opacity-70">Add another tool cutout to this organizer to align or offset.</span>
      )}
    </div>
  );
};

export default CutoutPlacementActions;
