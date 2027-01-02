"use client";

import React, { useEffect } from "react";
import { useEditorContext } from "@/components/editor/EditorContext";
import { useModelDataContext } from "@/components/editor/ModelDataContext";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import ItemType from "@/lib/replicad/model/ItemType";
import EditorHistoryType from "@/components/editor/history/EditorHistoryType";
import {
  edgeMatchShiftOf,
  nestShiftOf,
  pocketBoundsOf,
  pocketOutlineOf,
  shiftedCutout,
} from "@/lib/replicad/model/item/contour/CutoutPlacement";
import Item from "@/lib/replicad/model/Item";
import Contour from "@/lib/replicad/model/item/contour/Contour";
import { organizerFrameOf, toContainerFrame, toOrganizerFrame } from "@/lib/replicad/model/item/GroupFrames";

// While an "Align with tool pocket" or "Offset tool pocket" is waiting, the next
// cutout the user selects is the one to line up with; then the first cutout
// is selected again. Esc cancels.
const CutoutPickHandler = () => {
  const { cutoutPick, setCutoutPick, selectedId, setSelectedId, notice, setNotice } = useEditorContext();
  const { modelData, setModelData } = useModelDataContext();
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(undefined), 6000);
    return () => clearTimeout(timer);
  }, [notice, setNotice]);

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
    const find = (id: string) => findById(id);
    const sourcePlace = organizerFrameOf(cutoutPick.sourceId, findParentId, find);
    const targetPlace = organizerFrameOf(selectedId, findParentId, find);
    const found = findById(cutoutPick.sourceId) as (Item & Contour) | undefined;
    const picked = findById(selectedId) as (Item & Contour) | undefined;
    const sameOrganizer = !!sourcePlace && sourcePlace.organizer.id == targetPlace?.organizer.id;
    if (!found || !picked || picked.type != ItemType.Contour || !sameOrganizer) {
      setNotice("Pick another tool pocket in the same organizer, or press Esc.");
      return;
    }
    // Worked out in the organizer's frame, so pockets in groups line up too.
    const frame = sourcePlace!.frame;
    const source = toOrganizerFrame(found, frame);
    const target = toOrganizerFrame(picked, targetPlace!.frame);
    const place = (moved: Item & Contour) => updateItem(toContainerFrame(moved, frame));
    if (cutoutPick.mode == "offset") {
      const moving = pocketOutlineOf(source);
      const fixed = pocketOutlineOf(target);
      if (moving.length > 2 && fixed.length > 2) {
        const { shift, nested } = nestShiftOf(moving, fixed, cutoutPick.gap ?? 0);
        setModelData(place(shiftedCutout(source, shift)), EditorHistoryType.OBJ_UPDATED, source.id);
        if (!nested) {
          setNotice("These two don't overlap across the move, so the gap is measured between their outer edges.");
        }
      }
    } else {
      const moving = pocketBoundsOf(source);
      const fixed = pocketBoundsOf(target);
      if (moving && fixed && cutoutPick.side) {
        const shift = edgeMatchShiftOf(moving, fixed, cutoutPick.side);
        setModelData(place(shiftedCutout(source, shift)), EditorHistoryType.OBJ_UPDATED, source.id);
      }
    }
    setCutoutPick(undefined);
    setSelectedId(cutoutPick.sourceId);
  }, [selectedId, cutoutPick, modelData, setModelData, setCutoutPick, setSelectedId, setNotice]);

  if (!cutoutPick) {
    return notice ? (
      <div
        id="cutout-pick-notice"
        className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-3 py-1.5 rounded-md bg-[rgba(0,0,0,0.8)] text-[#fff] text-sm shadow"
      >
        {notice}
      </div>
    ) : null;
  }
  const what =
    cutoutPick.mode == "offset" ? "to offset from" : `whose ${cutoutPick.side} edge to line up with`;
  return (
    <div
      id="cutout-pick-banner"
      className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-3 py-1.5 rounded-md bg-[rgba(0,0,0,0.8)] text-[#fff] text-sm shadow"
    >
      Click the tool cutout {what}. Esc to cancel.
      {notice && <div className="text-xs mt-1 opacity-80">{notice}</div>}
      <button type="button" className="ml-3 underline" onClick={() => setCutoutPick(undefined)}>
        Cancel
      </button>
    </div>
  );
};

export default CutoutPickHandler;
