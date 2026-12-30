"use client";

import { Dictionary } from "@/app/dictionaries";
import ActionButton from "@/components/editor/ui/action/ActionButton";
import React, { useState } from "react";
import Item from "@/lib/replicad/model/Item";
import Contour from "@/lib/replicad/model/item/contour/Contour";
import FingerHoleDialog from "../../../params/contour/FingerHoleDialog";

type Props = {
  dictionary: Dictionary;
  item: Item & Contour;
};

const icon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <circle cx="9" cy="12" r="3" />
    <circle cx="16" cy="12" r="2" />
  </svg>
);

// Actions menu entry that opens the finger-hole placement pop-up.
const FingerHolesAction = ({ dictionary, item }: Props) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ActionButton
        dictionary={dictionary}
        id={"finger-holes"}
        onClick={() => setOpen(true)}
        icon={icon}
        label="Finger Pockets…"
        tooltip="Place finger pockets in the organizer"
      ></ActionButton>
      {open && <FingerHoleDialog itemId={item.id} onClose={() => setOpen(false)} />}
    </>
  );
};

export default FingerHolesAction;
