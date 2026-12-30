"use client";

import { Dictionary } from "@/app/dictionaries";
import React, { ChangeEvent } from "react";
import EditField from "../../EditField";
import Item from "@/lib/replicad/model/Item";
import TextItem, { TextStyle, textStyleOf } from "@/lib/replicad/model/item/TextItem";
import TextEditField from "../../TextEditField";
import ColorSwatches from "@/components/fields/ColorSwatches";
import { useModelDataContext } from "@/components/editor/ModelDataContext";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import ItemType from "@/lib/replicad/model/ItemType";
import Gridfinity, { isHollowOrganizer, organizerTopOf } from "@/lib/replicad/model/item/gridfinity/Gridfinity";
import { textSurfaceOf } from "@/lib/replicad/model/item/TextSurface";
import { DEFAULT_PART_COLOR, contrastingColorOf } from "@/lib/data/FilamentColors";

type Props = {
  dictionary: Dictionary;
  item: Item & TextItem;
  onItemChange: (item: Item) => void;
};

const STYLES: { style: TextStyle; label: string; hint: string }[] = [
  { style: TextStyle.RAISED, label: "Raised", hint: "Added on top of the organizer" },
  { style: TextStyle.CUT, label: "Cut in", hint: "Engraved into the top" },
  { style: TextStyle.EMBEDDED, label: "Embedded", hint: "Flush with the top, a separate body in another colour" },
];

// Text lies flat on the organizer's top face or a cutout's floor: it moves in
// X/Y and turns about Z only.
const TextItemEdit = ({ item, onItemChange }: Props) => {
  const { modelData } = useModelDataContext();
  const { findParentId, findById } = forModelData(modelData);
  const parentId = findParentId(item.id);
  const parent = parentId ? findById(parentId) : undefined;
  const organizerColor =
    parent?.type == ItemType.Gridfinity ? parent.params.color ?? DEFAULT_PART_COLOR : DEFAULT_PART_COLOR;
  const style = textStyleOf(item);
  const organizer = parent?.type == ItemType.Gridfinity ? (parent as Item & Gridfinity) : undefined;
  const surface = organizer && !isHollowOrganizer(organizer) ? textSurfaceOf(organizer, item) : undefined;
  const top = organizer ? organizerTopOf(organizer) : 0;
  const floor = Math.max(0, organizer?.params.wallThickness ?? 0);

  const number = (name: string) => (event: ChangeEvent<HTMLInputElement>) => {
    const value = Number.parseFloat(event.target.value);
    if (Number.isFinite(value)) onItemChange({ ...item, [name]: value });
  };
  const translation = item.translation ?? { x: 0, y: 0, z: 0 };
  const rotation = item.rotation ?? { x: 0, y: 0, z: 0 };

  const setStyle = (next: TextStyle) => {
    let color = item.color;
    if (next == TextStyle.EMBEDDED && (!color || color.toLowerCase() == organizerColor.toLowerCase())) {
      color = contrastingColorOf(organizerColor);
    }
    onItemChange({ ...item, style: next, color } as Item);
  };

  return (
    <>
      <div className="span-all flex flex-col gap-1" id="text-style">
        <span className="text-sm">Style</span>
        <div className="flex flex-row gap-1 flex-wrap">
          {STYLES.map((it) => (
            <button
              key={it.style}
              type="button"
              id={`text-style-${it.style}`}
              title={it.hint}
              aria-pressed={style == it.style}
              className={
                "px-2 py-0.5 rounded border text-sm " +
                (style == it.style
                  ? "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white"
                  : "border-black/40 dark:border-white/40")
              }
              onClick={() => setStyle(it.style)}
            >
              {it.label}
            </button>
          ))}
          <button
            type="button"
            id="text-bold"
            aria-pressed={!!item.bold}
            title="Bold"
            className={
              "px-2 py-0.5 rounded border text-sm font-bold " +
              (item.bold
                ? "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white"
                : "border-black/40 dark:border-white/40")
            }
            onClick={() => onItemChange({ ...item, bold: !item.bold } as Item)}
          >
            B
          </button>
        </div>
      </div>
      <TextEditField
        value={item.text}
        onChange={(event) => onItemChange({ ...item, text: event.target.value })}
        label={"Text"}
        name={"text"}
      ></TextEditField>
      <EditField
        value={item.fontSize}
        onChange={number("fontSize")}
        label={"Font size (mm)"}
        name={"font-size"}
        numberRange={{ min: 1, max: 200, step: 0.5 }}
      ></EditField>
      <EditField
        value={item.height}
        onChange={number("height")}
        label={style == TextStyle.RAISED ? "Height (mm)" : "Depth (mm)"}
        name={"height"}
        numberRange={{ min: 0.1, max: 20, step: 0.1 }}
      ></EditField>
      {style != TextStyle.CUT && (
        <div className="span-all">
          <ColorSwatches
            id="text-color"
            label={style == TextStyle.EMBEDDED ? "Colour (must differ from the organizer)" : "Colour"}
            value={item.color ?? (style == TextStyle.EMBEDDED ? contrastingColorOf(organizerColor) : organizerColor)}
            exclude={style == TextStyle.EMBEDDED ? [organizerColor] : []}
            onChange={(color) => onItemChange({ ...item, color } as Item)}
          ></ColorSwatches>
          <p className="text-xs opacity-70 mt-1">
            {style == TextStyle.EMBEDDED
              ? "Exported as a separate body that sits in a pocket of the same shape, for a second filament."
              : "Same colour as the organizer prints as one piece; another colour exports as a separate body."}
          </p>
        </div>
      )}
      <div className="span-all flex flex-row gap-2">
        <EditField
          value={translation.x}
          onChange={(event) => {
            const x = Number.parseFloat(event.target.value);
            if (Number.isFinite(x)) onItemChange({ ...item, translation: { ...translation, x } });
          }}
          label={"X (mm)"}
          name={"x"}
          numberRange={{ min: -9999, max: 9999, step: 0.5 }}
        ></EditField>
        <EditField
          value={translation.y}
          onChange={(event) => {
            const y = Number.parseFloat(event.target.value);
            if (Number.isFinite(y)) onItemChange({ ...item, translation: { ...translation, y } });
          }}
          label={"Y (mm)"}
          name={"y"}
          numberRange={{ min: -9999, max: 9999, step: 0.5 }}
        ></EditField>
        <EditField
          value={rotation.z}
          onChange={(event) => {
            const z = Number.parseFloat(event.target.value);
            if (Number.isFinite(z)) onItemChange({ ...item, rotation: { ...rotation, z } });
          }}
          label={"Rotation (°)"}
          name={"rotationZ"}
          numberRange={{ min: -360, max: 360, step: 1 }}
        ></EditField>
      </div>
      <p id="text-surface-note" className="span-all text-xs opacity-70">
        Text lies flat on the organizer&apos;s top face, or on the floor of a tool
        cutout when its middle is over one.{" "}
        {surface?.onFloor ? "It is on a cutout's floor now." : ""}
      </p>
      {surface?.spans && (
        <p id="text-spans-warning" className="span-all text-xs text-orange-700 dark:text-orange-400">
          Part of this text is over a different height (a pocket edge or another
          depth zone), so it will be cut off or hang over a step. Move it fully
          onto one surface.
        </p>
      )}
      {surface?.onFloor && style != TextStyle.RAISED && item.height > surface.z - floor + 1e-6 && (
        <p id="text-depth-note" className="span-all text-xs text-orange-700 dark:text-orange-400">
          Only {(surface.z - floor).toFixed(1)} mm of floor is above the floor limit here, so
          the text is cut that deep instead of {item.height} mm.
        </p>
      )}
      {surface?.onFloor && style == TextStyle.RAISED && surface.z + item.height > top + 1e-6 && (
        <p id="text-height-note" className="span-all text-xs text-orange-700 dark:text-orange-400">
          This raised text sticks up above the organizer&apos;s top.
        </p>
      )}
    </>
  );
};

export default TextItemEdit;
