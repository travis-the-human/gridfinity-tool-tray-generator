"use client";

import React, { useState } from "react";
import FieldNote, { PanelNotes } from "@/components/fields/FieldNote";
import Item from "@/lib/replicad/model/Item";
import ItemType from "@/lib/replicad/model/ItemType";
import Contour from "@/lib/replicad/model/item/contour/Contour";
import { fingerHoleSettingsOf } from "@/lib/replicad/model/item/contour/CutoutParams";
import Gridfinity, { maxCutoutDepthOf } from "@/lib/replicad/model/item/gridfinity/Gridfinity";
import { useModelDataContext } from "@/components/editor/ModelDataContext";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import EditorHistoryType from "@/components/editor/history/EditorHistoryType";
import Button from "@/components/Button";
import FingerHoleDialog from "./FingerHoleDialog";

type Props = { contourId: string };

// Properties of a tool pocket's finger pockets (their own row in the tree).
const FingerPocketsEdit = ({ contourId }: Props) => {
  const { modelData, setModelData } = useModelDataContext();
  const [open, setOpen] = useState(false);
  const { findById, findParentId } = forModelData(modelData);
  const contour = findById(contourId) as (Item & Contour) | undefined;
  if (!contour || contour.type != ItemType.Contour || !contour.cutout) return null;
  const holes = fingerHoleSettingsOf(contour.cutout);
  const parentId = findParentId(contour.id);
  const parent = parentId ? findById(parentId) : undefined;
  const maxDepth = parent?.type == ItemType.Gridfinity ? maxCutoutDepthOf(parent as Item & Gridfinity) : undefined;
  const room = maxDepth != undefined ? Math.max(0, maxDepth - Math.min(contour.height, maxDepth)) : undefined;
  const limited = room != undefined && holes.depth > room + 1e-6;
  const depthText = `${limited ? room!.toFixed(1) : holes.depth} mm below the pocket floor`;

  return (
    <>
      <p id="finger-pockets-summary" className="span-all text-sm">
        {holes.positions.length} finger pocket{holes.positions.length == 1 ? "" : "s"} in {contour.name},{" "}
        {holes.diameter} mm across, {depthText}.
      </p>
      {limited && (
        <PanelNotes>
          <FieldNote kind="warning" id="finger-pockets-limited" title="Finger pockets shallower">
            Limited from {holes.depth} mm to {room!.toFixed(1)} mm below the pocket floor by the organizer floor (its
            wall thickness).
          </FieldNote>
        </PanelNotes>
      )}
      <div className="span-all flex flex-col items-start gap-2">
        <Button id="edit-finger-pockets" size="medium" style="secondary" type="button" onClick={() => setOpen(true)}>
          Place / edit finger pockets…
        </Button>
        <Button
          id="remove-finger-pockets"
          size="medium"
          style="secondary"
          type="button"
          onClick={() =>
            setModelData(
              forModelData(modelData).updateItem({ ...contour, cutout: { ...contour.cutout!, fingerHoles: [] } }),
              EditorHistoryType.OBJ_UPDATED,
              contour.id
            )
          }
        >
          Remove all
        </Button>
      </div>
      {open && <FingerHoleDialog itemId={contour.id} onClose={() => setOpen(false)} />}
    </>
  );
};

export default FingerPocketsEdit;
