"use client";

import React, { useEffect, useRef } from "react";
import { useEditorContext } from "@/components/editor/EditorContext";
import { useModelDataContext } from "@/components/editor/ModelDataContext";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import ItemType from "@/lib/replicad/model/ItemType";
import EditorHistoryType from "@/components/editor/history/EditorHistoryType";
import {
  centreAlignShiftOf,
  offsetShiftOf,
  pocketBoundsOf,
  shiftedCutout,
} from "@/lib/replicad/model/item/contour/CutoutPlacement";
import Item from "@/lib/replicad/model/Item";
import Contour from "@/lib/replicad/model/item/contour/Contour";

// While an "Align with cutout" or "Offset cutout" is waiting, the next
// cutout the user selects is the one to line up with; then the first cutout
// is selected again. Esc cancels.
const CutoutPickHandler = () => {
  const { cutoutPick, setCutoutPick, selectedId, setSelectedId } = useEditorContext();
  const { modelData, setModelData } = useModelDataContext();
  const message = useRef<string>();

  useEffect(() => {
    if (!cutoutPick) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key == "Escape") {
        setCutoutPick(undefined);
        setSelectedId(cutoutPick.sourceId);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cutoutPick, setCutoutPick, setSelectedId]);

  useEffect(() => {
    if (!cutoutPick || !selectedId || selectedId == cutoutPick.sourceId) return;
    const { findById, findParentId, updateItem } = forModelData(modelData);
    const source = findById(cutoutPick.sourceId) as (Item & Contour) | undefined;
    const target = findById(selectedId) as (Item & Contour) | undefined;
    const sameOrganizer = findParentId(selectedId) == findParentId(cutoutPick.sourceId);
    if (!source || !target || target.type != ItemType.Contour || !sameOrganizer) {
      message.current = "Pick another tool cutout in the same organizer.";
      return;
    }
    const moving = pocketBoundsOf(source);
    const fixed = pocketBoundsOf(target);
    if (moving && fixed) {
      const shift =
        cutoutPick.mode == "offset"
          ? offsetShiftOf(moving, fixed, cutoutPick.gap ?? 0)
          : centreAlignShiftOf(moving, fixed, cutoutPick.mode == "align-x" ? "x" : "y");
      setModelData(updateItem(shiftedCutout(source, shift)), EditorHistoryType.OBJ_UPDATED, source.id);
    }
    setCutoutPick(undefined);
    setSelectedId(cutoutPick.sourceId);
  }, [selectedId, cutoutPick, modelData, setModelData, setCutoutPick, setSelectedId]);

  if (!cutoutPick) return null;
  const what =
    cutoutPick.mode == "offset"
      ? "to offset from"
      : cutoutPick.mode == "align-x"
        ? "to line up with (same X)"
        : "to line up with (same Y)";
  return (
    <div
      id="cutout-pick-banner"
      className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-3 py-1.5 rounded-md bg-black text-white dark:bg-white dark:text-black text-sm shadow"
    >
      Click the tool cutout {what}. Esc to cancel.
      <button type="button" className="ml-3 underline" onClick={() => setCutoutPick(undefined)}>
        Cancel
      </button>
    </div>
  );
};

export default CutoutPickHandler;
