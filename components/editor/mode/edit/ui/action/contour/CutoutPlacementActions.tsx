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
  edgeInsetOf,
  insideBoundsOf,
  pocketBoundsOf,
  shiftedCutout,
} from "@/lib/replicad/model/item/contour/CutoutPlacement";
import { useLengthUnit } from "@/lib/units/LengthUnit";
import { organizerFrameOf, toContainerFrame, toOrganizerFrame, worldChildrenOf } from "@/lib/replicad/model/item/GroupFrames";

type Props = {
  dictionary: Dictionary;
  item: Item & Contour;
};

const smallButton =
  "btn btn-small";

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
  const { findParentId, findById } = forModelData(modelData);
  // A tool pocket in a group is worked on in the organizer's frame and put back.
  const placed = organizerFrameOf(item.id, findParentId, (id) => findById(id));
  const organizer = placed?.organizer;
  const wall = organizer?.params.wallThickness ?? 1.2;
  const [gap, setGap] = useState<number>(wall);
  useEffect(() => setGap((current) => Math.max(current, wall)), [wall]);
  if (!organizer) return null;

  const frame = placed!.frame;
  const siblings = worldChildrenOf(organizer).filter((it) => it.type == ItemType.Contour && it.id != item.id);
  const inset = edgeInsetOf(organizer.params);
  const insetText =
    inset > wall
      ? `${units.toUnit(inset)} ${units.unit} in from the outside (inside the stacking lip)`
      : `${units.toUnit(inset)} ${units.unit} in from the outside (the wall thickness)`;

  const alignToEdge = (side: EdgeSide) => {
    const world = toOrganizerFrame(item, frame);
    const pocket = pocketBoundsOf(world);
    if (!pocket) return;
    const moved = toContainerFrame(shiftedCutout(world, edgeAlignShiftOf(pocket, insideBoundsOf(organizer.params), side)), frame);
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
              title={`Pocket edge, chamfer included, ${insetText}: ${it.title.toLowerCase()}`}
              onClick={() => alignToEdge(it.side)}
            >
              {it.label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <span className="font-semibold">Align with tool pocket</span>
        <div className="flex flex-row gap-1">
          {SIDES.map((it) => (
            <button
              key={it.side}
              type="button"
              id={`align-cutout-${it.side}`}
              className={smallButton}
              disabled={siblings.length == 0}
              title={`Line up the ${it.title.toLowerCase()} edge with the tool pocket you click next`}
              onClick={() => setCutoutPick({ sourceId: item.id, mode: "align-edge", side: it.side })}
            >
              {it.label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <span className="font-semibold">Offset tool pocket</span>
        <div className="flex flex-row items-center gap-1">
          <input
            id="offset-cutout-gap"
            type="number"
            className="field-input min-h-0 w-20 px-1"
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
            title="Then click the other tool pocket. Slides left/right if the two sit side by side, front/back if one is in front of the other."
            onClick={() => {
              const value = Math.max(gap, wall);
              setGap(value);
              setCutoutPick({ sourceId: item.id, mode: "offset", gap: value });
            }}
          >
            Pick tool pocket…
          </button>
        </div>
        <span className="text-xs opacity-70">
          The wall left between the two pockets at their closest points, measured from the outer edge of
          each lead-in chamfer. At least the wall thickness, {units.toUnit(wall)} {units.unit}.
        </span>
      </div>
      {siblings.length == 0 && (
        <span className="text-xs opacity-70">Add another tool pocket to this organizer to align or offset.</span>
      )}
    </div>
  );
};

export default CutoutPlacementActions;
