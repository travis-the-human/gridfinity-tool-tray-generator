"use client";

import { Dictionary } from "@/app/dictionaries";
import React, { ReactNode } from "react";

type Props = {
  dictionary: Dictionary;
  children: ReactNode;
  className?: string;
};

const ActionButtons = ({ children, className }: Props) => {
  return (
    <div
      className={
        "flex flex-row flex-wrap items-center gap-x-4 gap-y-1 " + (className ?? "")
      }
    >
      {children}
    </div>
  );
};

export default ActionButtons;
