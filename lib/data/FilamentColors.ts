// Common filament colours, the ones Bambu Lab, Polymaker, Prusament and eSUN
// all sell; hex values are Bambu Lab PLA Basic's published codes.
export type FilamentColor = { name: string; hex: string };

export const FILAMENT_COLORS: FilamentColor[] = [
  { name: "Black", hex: "#000000" },
  { name: "White", hex: "#FFFFFF" },
  { name: "Light Gray", hex: "#D1D3D5" },
  { name: "Gray", hex: "#8E9089" },
  { name: "Dark Gray", hex: "#545454" },
  { name: "Silver", hex: "#A6A9AA" },
  { name: "Red", hex: "#C12E1F" },
  { name: "Orange", hex: "#FF6A13" },
  { name: "Yellow", hex: "#F4EE2A" },
  { name: "Green", hex: "#00AE42" },
  { name: "Turquoise", hex: "#00B1B7" },
  { name: "Blue", hex: "#0A2989" },
  { name: "Cobalt Blue", hex: "#0056B8" },
  { name: "Purple", hex: "#5E43B7" },
  { name: "Pink", hex: "#F55A74" },
  { name: "Brown", hex: "#9D432C" },
  { name: "Beige", hex: "#F7E6DE" },
];

export const DEFAULT_PART_COLOR = "#545454";
export const DEFAULT_TEXT_COLOR = "#FFFFFF";

export const colorNameOf = (hex?: string) =>
  FILAMENT_COLORS.find((it) => it.hex.toLowerCase() == (hex ?? "").toLowerCase())?.name ?? (hex ?? "Default");

// A colour that differs from the given one, for embedded text.
export const contrastingColorOf = (hex: string) =>
  hex.toLowerCase() == DEFAULT_TEXT_COLOR.toLowerCase() ? "#000000" : DEFAULT_TEXT_COLOR;
