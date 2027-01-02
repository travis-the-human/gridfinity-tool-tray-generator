"use client";

import React, { ReactNode } from "react";
import { FieldNotes } from "./FieldNote";
import { FILAMENT_COLORS } from "@/lib/data/FilamentColors";

type Props = {
  id?: string;
  label?: string;
  value?: string;
  onChange: (hex: string) => void;
  // Colours that can't be picked here (e.g. the organizer's, for embedded text).
  exclude?: string[];
  notes?: ReactNode;
};

// A row of common filament colours.
const ColorSwatches = ({ id, label = "Colour", value, onChange, exclude = [], notes }: Props) => {
  const excluded = exclude.map((it) => it.toLowerCase());
  return (
    <div id={id} className="flex flex-col gap-1">
      <span className="text-sm">
        {label}
        {value && (
          <span className="opacity-70">
            {label ? ": " : ""}
            {FILAMENT_COLORS.find((it) => it.hex.toLowerCase() == value.toLowerCase())?.name ?? value}
          </span>
        )}
        {notes && <FieldNotes>{notes}</FieldNotes>}
      </span>
      <div className="flex flex-row flex-wrap gap-1">
        {FILAMENT_COLORS.map((color) => {
          const disabled = excluded.includes(color.hex.toLowerCase());
          const selected = value?.toLowerCase() == color.hex.toLowerCase();
          return (
            <button
              key={color.hex}
              type="button"
              title={disabled ? `${color.name} (same as the organizer)` : color.name}
              aria-label={color.name}
              aria-pressed={selected}
              disabled={disabled}
              data-color={color.hex}
              className={
                "color-swatch size-6 rounded-full border " +
                (selected ? "ring-2 ring-offset-1 ring-selected border-black " : "border-black/30 ") +
                (disabled ? "opacity-25 cursor-not-allowed" : "")
              }
              style={{ background: color.hex }}
              onClick={() => onChange(color.hex)}
            ></button>
          );
        })}
      </div>
    </div>
  );
};

export default ColorSwatches;
