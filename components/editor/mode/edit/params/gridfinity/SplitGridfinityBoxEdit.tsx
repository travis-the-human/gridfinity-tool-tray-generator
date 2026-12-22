"use client";

import { useModelDataContext } from "@/components/editor/ModelDataContext";
import Item from "@/lib/replicad/model/Item";
import { SplitModification } from "@/lib/replicad/model/item/gridfinity/SplitModification";
import PrinterBedSplit from "./PrinterBedSplit";
import { activeOrganizerOf } from "../../GridfinitySplitContext";
import { isHollowOrganizer } from "@/lib/replicad/model/item/gridfinity/Gridfinity";
import CheckboxField from "@/components/fields/CheckboxField";

type Props = {
  item: Item & SplitModification;
  onItemChange: (item: Item) => void;
};

const SplitGridfinityBoxEdit = ({ item, onItemChange }: Props) => {
  const { modelData } = useModelDataContext();
  const gridfinity = activeOrganizerOf(modelData, item.id);
  if (!gridfinity) return null;
  if (isHollowOrganizer(gridfinity)) {
    return (
      <p id="hollow-split-note" className="span-all text-sm">
        An empty (hollow) bin can&apos;t be split: there is no material at the seam
        to join the pieces. This split is ignored; delete it, or make the bin
        smaller so it fits the printer bed.
      </p>
    );
  }

  return (
    <>
      <p className="span-all text-sm">
        Click the grid lines on top of the organizer in the 3D view to add or
        remove split lines, or let the printer bed size decide.
      </p>
      <div className="span-all">
        <PrinterBedSplit params={gridfinity.params}></PrinterBedSplit>
      </div>
      <div className="span-all flex flex-col gap-1" id="split-biscuits">
        <CheckboxField
          value={item.biscuits !== false}
          onChange={(event) => onItemChange({ ...item, biscuits: event.target.checked } as Item)}
          label="Biscuits across the split lines"
          name="splitBiscuits"
        ></CheckboxField>
        <p className="text-xs opacity-70">
          Two separate biscuits per split line, each with a crush rib, press into
          slots in both pieces to line them up. They go where no tool pocket is
          within 1 mm (fewer if there isn&apos;t room) and export as one extra part,
          &quot;{gridfinity.name}-biscuits&quot;. Not meant to carry load.
        </p>
      </div>
    </>
  );
};

export default SplitGridfinityBoxEdit;
