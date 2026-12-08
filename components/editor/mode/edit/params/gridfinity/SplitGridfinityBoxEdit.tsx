"use client";

import { useModelDataContext } from "@/components/editor/ModelDataContext";
import Item from "@/lib/replicad/model/Item";
import { SplitModification } from "@/lib/replicad/model/item/gridfinity/SplitModification";
import PrinterBedSplit from "./PrinterBedSplit";
import { activeOrganizerOf } from "../../GridfinitySplitContext";

type Props = {
  item: Item & SplitModification;
  onItemChange: (item: Item) => void;
};

const SplitGridfinityBoxEdit = ({ item }: Props) => {
  const { modelData } = useModelDataContext();
  const gridfinity = activeOrganizerOf(modelData, item.id);
  if (!gridfinity) return null;

  return (
    <>
      <p className="span-all text-sm">
        Click the grid lines on top of the organizer in the 3D view to add or
        remove split lines, or let the printer bed size decide.
      </p>
      <div className="span-all">
        <PrinterBedSplit params={gridfinity.params}></PrinterBedSplit>
      </div>
    </>
  );
};

export default SplitGridfinityBoxEdit;
