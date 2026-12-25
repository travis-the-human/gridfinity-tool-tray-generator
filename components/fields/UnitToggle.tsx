"use client";

import React from "react";
import { useLengthUnit } from "@/lib/units/LengthUnit";

// mm / in switch for the length fields next to it.
const UnitToggle = ({ className = "" }: { className?: string }) => {
  const { unit, setUnit } = useLengthUnit();
  const option = (value: "mm" | "in") => (
    <button
      type="button"
      className={
        "unit-toggle-" + value + " px-2 py-0.5 " +
        (unit == value ? "bg-black text-white dark:bg-white dark:text-black" : "")
      }
      aria-pressed={unit == value}
      onClick={() => setUnit(value)}
    >
      {value}
    </button>
  );
  return (
    <div
      className={"unit-toggle inline-flex text-xs rounded border border-black dark:border-white overflow-hidden " + className}
      title="Enter lengths in millimetres or inches"
    >
      {option("mm")}
      {option("in")}
    </div>
  );
};

export default UnitToggle;
