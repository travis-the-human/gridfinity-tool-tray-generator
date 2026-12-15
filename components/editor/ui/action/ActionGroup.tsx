"use client";

import { Dictionary } from "@/app/dictionaries";
import React, { ReactNode } from "react";

type Props = {
  dictionary: Dictionary;
  name: string;
  children: ReactNode;
};

// A labelled run of toolbar buttons, laid out horizontally.
const ActionGroup = ({ name, children }: Props) => {
  return (
    <div className="action-group flex flex-row items-center gap-1">
      <span className="text-xs font-semibold uppercase tracking-wide opacity-60 mr-1">
        {name}
      </span>
      {children}
    </div>
  );
};

export default ActionGroup;
