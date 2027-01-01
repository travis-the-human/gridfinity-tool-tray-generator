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
        (unit == value ? "btn-primary" : "")
      }
      aria-pressed={unit == value}
      onClick={() => setUnit(value)}
    >
      {value}
    </button>
  );
  return (
    <div
      className={"unit-toggle field-input min-h-0 inline-flex justify-self-start self-center w-fit p-0 text-xs overflow-hidden " + className}
      title="Enter lengths in millimetres or inches"
    >
      {option("mm")}
      {option("in")}
    </div>
  );
};

export default UnitToggle;
