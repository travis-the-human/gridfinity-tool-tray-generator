"use client";

import { useModelDataContext } from "@/components/editor/ModelDataContext";
import FieldNote, { PanelNotes } from "@/components/fields/FieldNote";
import Item from "@/lib/replicad/model/Item";
import { SplitModification } from "@/lib/replicad/model/item/gridfinity/SplitModification";
import PrinterBedSplit from "./PrinterBedSplit";
import { activeOrganizerOf } from "../../GridfinitySplitContext";
import { isHollowOrganizer } from "@/lib/replicad/model/item/gridfinity/Gridfinity";
import CheckboxField from "@/components/fields/CheckboxField";
import { isMidCellCut } from "@/lib/replicad/model/item/gridfinity/FootBiscuits";

type Props = {
  item: Item & SplitModification;
  onItemChange: (item: Item) => void;
};

const SplitGridfinityBoxEdit = ({ item, onItemChange }: Props) => {
  const { modelData } = useModelDataContext();
  const gridfinity = activeOrganizerOf(modelData, item.id);
  if (!gridfinity) return null;
  const hollow = isHollowOrganizer(gridfinity);
  const cuts = item.cuts ?? [];
  const boundaryCuts = cuts.filter((cut) => !isMidCellCut(cut)).length;

  return (
    <>
      <PanelNotes>
        <FieldNote id="split-how-to">
          Click the lines on top of the organizer in the 3D view to add or remove split lines, or let the printer bed
          size decide. The green lines run through the middle of the cells: a split there cuts the Gridfinity feet in
          half, and each halved foot gets a flat biscuit below the floor, so no storage space is lost. Grey lines are
          the cell boundaries.
        </FieldNote>
        {hollow && boundaryCuts > 0 && (
          <FieldNote kind="warning" id="hollow-split-note" title="Some pieces aren't joined">
            This bin is hollow: a split on a grey cell boundary has no material to hold a biscuit, so those pieces
            aren&apos;t joined. Use the green lines through the middle of the cells instead.
          </FieldNote>
        )}
      </PanelNotes>
      <div className="span-all">
        <PrinterBedSplit params={gridfinity.params}></PrinterBedSplit>
      </div>
      <div className="span-all" id="split-biscuits">
        <CheckboxField
          value={item.biscuits !== false}
          onChange={(event) => onItemChange({ ...item, biscuits: event.target.checked } as Item)}
          label="Biscuits across the split lines"
          name="splitBiscuits"
          notes={
            <FieldNote>
              Biscuits with a crush rib press into slots in both pieces to line them up. A split through the middle of
              cells gets one flat 16 × 10 × 1.6 mm biscuit in each foot it halves (works in hollow bins too). A split
              on cell boundaries of a solid organizer gets two upright biscuits where no tool pocket is within 1 mm
              (fewer if there isn&apos;t room). All export as one extra part, &quot;{gridfinity.name}-biscuits&quot;.
              Not meant to carry load.
            </FieldNote>
          }
        ></CheckboxField>
      </div>
    </>
  );
};

export default SplitGridfinityBoxEdit;
