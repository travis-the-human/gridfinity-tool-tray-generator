"use client";

import { useCallback, useEffect, useState } from "react";

export type LengthUnit = "mm" | "in";

const KEY = "lengthUnit";
const EVENT = "length-unit-change";
const MM_PER_INCH = 25.4;

const storedUnit = (): LengthUnit => {
  try {
    return localStorage.getItem(KEY) == "in" ? "in" : "mm";
  } catch {
    return "mm";
  }
};

export const toUnit = (mm: number, unit: LengthUnit) =>
  unit == "in" ? Math.round((mm / MM_PER_INCH) * 1000) / 1000 : mm;

export const fromUnit = (value: number, unit: LengthUnit) =>
  unit == "in" ? Math.round(value * MM_PER_INCH * 1000) / 1000 : value;

// The unit for typed-in lengths, remembered in this browser and shared by
// every field that offers the switch.
export const useLengthUnit = () => {
  const [unit, setUnitState] = useState<LengthUnit>("mm");
  useEffect(() => {
    setUnitState(storedUnit());
    const listener = () => setUnitState(storedUnit());
    window.addEventListener(EVENT, listener);
    return () => window.removeEventListener(EVENT, listener);
  }, []);
  const setUnit = useCallback((next: LengthUnit) => {
    try {
      localStorage.setItem(KEY, next);
    } catch {}
    setUnitState(next);
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return {
    unit,
    setUnit,
    toUnit: (mm: number) => toUnit(mm, unit),
    fromUnit: (value: number) => fromUnit(value, unit),
    step: (mmStep: number) => (unit == "in" ? 0.01 : mmStep),
  };
};
