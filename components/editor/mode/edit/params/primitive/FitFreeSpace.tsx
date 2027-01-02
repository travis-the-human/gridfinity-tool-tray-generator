"use client";

import React from "react";
import FieldNote, { FieldNotes } from "@/components/fields/FieldNote";
import { useEditorContext } from "@/components/editor/EditorContext";
import EditorHistoryType from "@/components/editor/history/EditorHistoryType";
import { useModelDataContext } from "@/components/editor/ModelDataContext";
import Item from "@/lib/replicad/model/Item";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import { isHollowOrganizer } from "@/lib/replicad/model/item/gridfinity/Gridfinity";
import { MIN_POCKET_SIZE, planPocket, POCKET_CORNER_RADIUS } from "@/lib/replicad/model/item/gridfinity/CreatePocket";
import { organizerFrameOf, toContainerFrame } from "@/lib/replicad/model/item/GroupFrames";
import Primitive from "@/lib/replicad/model/item/Primitive";
import { BoxParams } from "@/lib/replicad/model/item/PrimitiveParams";

type Props = { item: Item & Primitive };

// Resizes and moves a box bonus pocket to the largest rectangle of free space
// in its organizer (the pocket itself doesn't count), as deep as it can go.
const FitFreeSpace = ({ item }: Props) => {
  const { modelData, setModelData } = useModelDataContext();
  const { setNotice } = useEditorContext();
  const { findParentId, findById, updateItem } = forModelData(modelData);
  const placed = organizerFrameOf(item.id, findParentId, (id) => findById(id));
  if (!placed) return null;
  const { organizer, frame } = placed;
  const hollow = isHollowOrganizer(organizer);
  const params = item.params as BoxParams;

  const round = (value: number) => Math.round(value * 100) / 100;

  const fit = () => {
    const plan = planPocket(organizer, { skip: item.id, chamfer: params.chamfer ?? 0 });
    if (!plan) {
      setNotice(
        `No free space of at least ${MIN_POCKET_SIZE} × ${MIN_POCKET_SIZE} mm with ${organizer.params.wallThickness} mm walls around it; the pocket is unchanged.`
      );
      return;
    }
    const local = toContainerFrame(
      {
        ...item,
        translation: { x: plan.center.x, y: plan.center.y, z: (item.translation?.z ?? 0) + frame.translation.z },
        rotation: { x: 0, y: 0, z: 0 },
      },
      frame
    );
    const moved = {
      ...item,
      params: {
        ...params,
        width: plan.width,
        length: plan.length,
        height: plan.depth,
        cornerRadius: Math.min(params.cornerRadius ?? POCKET_CORNER_RADIUS, plan.width / 2, plan.length / 2),
      },
      translation: { ...local.translation, x: round(local.translation!.x), y: round(local.translation!.y) },
      rotation: local.rotation,
    } as Item;
    setModelData(updateItem(moved), EditorHistoryType.OBJ_UPDATED, item.id);
    setNotice(`Bonus pocket now ${plan.width} × ${plan.length} mm, ${plan.depth.toFixed(1)} mm deep.`);
  };

  return (
    <div className="field">
      <span></span>
      <div className="flex flex-row items-center">
      <button
        type="button"
        id="fit-free-space-button"
        className="btn btn-small self-start"
        disabled={hollow}
        onClick={fit}
      >
        Fit largest free rectangle
      </button>
      <FieldNotes>
        {hollow ? (
          <FieldNote kind="warning" title="Not in a hollow bin">
            Hollow bins have no solid top to cut into.
          </FieldNote>
        ) : (
          <FieldNote>
            Resizes and moves this pocket to the largest rectangle of free space, keeping the wall thickness from the
            walls, tool pockets, finger pockets, other pockets and text.
          </FieldNote>
        )}
      </FieldNotes>
      </div>
    </div>
  );
};

export default FitFreeSpace;
