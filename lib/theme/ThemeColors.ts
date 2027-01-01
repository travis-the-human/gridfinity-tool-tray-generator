"use client";

import { useMemo } from "react";

// Drawings and 3D views can't use CSS classes, so they read the same values
// from app/theme.css here. Fallbacks are the Flat theme, for tests and the
// first render before styles load.
const FALLBACKS = {
  text: "#111111",
  page: "#ffffff",
  danger: "#b3261e",
  warning: "#9a4a00",
  ok: "#1e7a46",
  viewBg: "#f5f5f5",
  viewFloor: "#ffffff",
  viewGrid: "#cfcfcf",
  viewEdge: "#6b6b6b",
  viewSelected: "#0b57d0",
  viewText: "#111111",
  partTop: "#e4e4e4",
  partSide: "#cccccc",
  partDark: "#b5b5b5",
  partPocket: "#a3a3a3",
  partWall: "#7d7d7d",
  toolFill: "#dedede",
  paperOutline: "#0b57d0",
  traceOutline: "#b3261e",
  zoneText: "#111111",
};

export const ZONE_FALLBACKS = ["#8fb4f2", "#f2c063", "#7fcfa8", "#f0a0a0", "#bda6f0", "#82c9da"];

export type ThemeColors = typeof FALLBACKS & { zones: string[] };

const cssName = (key: string) => "--" + key.replace(/[A-Z]/g, (it) => "-" + it.toLowerCase());

const valueOf = (style: CSSStyleDeclaration | undefined, name: string, fallback: string) => {
  const value = style?.getPropertyValue(name).trim();
  return value ? value : fallback;
};

export const themeColors = (): ThemeColors => {
  const style =
    typeof document != "undefined" && document.body ? getComputedStyle(document.body) : undefined;
  const result = {} as Record<string, string>;
  for (const [key, fallback] of Object.entries(FALLBACKS)) {
    result[key] = valueOf(style, cssName(key), fallback);
  }
  const zones = ZONE_FALLBACKS.map((it, index) => valueOf(style, `--zone-${index + 1}`, it));
  return { ...(result as typeof FALLBACKS), zones };
};

export const useThemeColors = (): ThemeColors => useMemo(() => themeColors(), []);

// Any CSS colour as [r, g, b] 0–255, for drawing into OpenCV images.
export const rgbOf = (color: string): [number, number, number] => {
  if (typeof document != "undefined") {
    const context = document.createElement("canvas").getContext("2d");
    if (context) {
      context.fillStyle = "#000000";
      context.fillStyle = color;
      color = context.fillStyle;
    }
  }
  const hex = color.match(/^#([0-9a-f]{6})$/i);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const rgb = color.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i);
  return rgb ? [+rgb[1], +rgb[2], +rgb[3]] : [0, 0, 0];
};
