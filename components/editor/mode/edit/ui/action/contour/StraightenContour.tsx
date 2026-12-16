"use client";

import { Dictionary } from "@/app/dictionaries";
import ActionButton from "@/components/editor/ui/action/ActionButton";
import React from "react";
import Item from "@/lib/replicad/model/Item";
import Contour from "@/lib/replicad/model/item/contour/Contour";
import { useModelDataContext } from "@/components/editor/ModelDataContext";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import EditorHistoryType from "@/components/editor/history/EditorHistoryType";
import { alignAngleOf, alignedContoursOf } from "@/lib/replicad/model/item/contour/AutoAlign";
import { queryContourList } from "@/lib/data/contour/ContourPoints";

type Props = {
  dictionary: Dictionary;
  item: Item & Contour;
};

const icon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
    <rect x="3" y="9" width="18" height="6" rx="2" />
    <path d="M7 5l10 0M7 19h10" strokeDasharray="2 2" />
  </svg>
);

// Turns an existing cutout so the tool lies straight along X (its position
// and rotation setting stay the same; finger holes are not moved).
const StraightenContour = ({ dictionary, item }: Props) => {
  const { modelData, setModelData } = useModelDataContext();
  const outer =
    item.points.length > 0 ? queryContourList(item.points).findLargestContourOf().contour.points : [];
  const crooked = alignAngleOf(outer) != 0;
  const straighten = () => {
    const updated = { ...item, points: alignedContoursOf(item.points) };
    setModelData(forModelData(modelData).updateItem(updated), EditorHistoryType.OBJ_UPDATED, item.id);
  };
  return (
    <ActionButton
      dictionary={dictionary}
      id={"straighten-contour"}
      onClick={straighten}
      icon={icon}
      label="Straighten"
      tooltip={crooked ? "Turn the tool so it lies along X" : "Already straight"}
      disabled={!crooked}
    ></ActionButton>
  );
};

export default StraightenContour;
