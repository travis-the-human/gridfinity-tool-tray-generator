"use client";

import { Dictionary } from "@/app/dictionaries";
import FieldNote from "@/components/fields/FieldNote";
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
import { placedTextFor } from "@/lib/replicad/model/item/PlacedText";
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
  const { organizer, placed } = placedTextFor(item.id, findParentId, findById);
  const organizerColor = organizer?.params.color ?? DEFAULT_PART_COLOR;
  const style = textStyleOf(item);
  const surface =
    organizer && placed && !isHollowOrganizer(organizer) ? textSurfaceOf(organizer, placed.world as any) : undefined;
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

  const depthCut =
    !!surface?.onFloor && style != TextStyle.RAISED && item.height > surface.z - floor + 1e-6;
  const raisedAbove = !!surface?.onFloor && style == TextStyle.RAISED && surface.z + item.height > top + 1e-6;

  return (
    <>
      <div className="span-all flex flex-col gap-1" id="text-style">
        <span className="text-sm field-label-row">
          Style
          <span className="field-notes">
            <FieldNote>
              {STYLES.map((it) => (
                <p key={it.style}>
                  <b>{it.label}</b>: {it.hint.toLowerCase()}.
                </p>
              ))}
            </FieldNote>
          </span>
        </span>
        <div className="flex flex-row gap-1 flex-wrap">
          {STYLES.map((it) => (
            <button
              key={it.style}
              type="button"
              id={`text-style-${it.style}`}
              title={it.hint}
              aria-pressed={style == it.style}
              className={
                "btn btn-small " + (style == it.style ? "btn-primary" : "")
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
              "btn btn-small font-bold " + (item.bold ? "btn-primary" : "")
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
        state={depthCut || raisedAbove ? "warning" : undefined}
        notes={
          <>
            {depthCut && (
              <FieldNote kind="warning" id="text-depth-note" title="Cut shallower">
                Only {(surface!.z - floor).toFixed(1)} mm of floor is above the floor limit here, so the text is cut
                that deep instead of {item.height} mm.
              </FieldNote>
            )}
            {raisedAbove && (
              <FieldNote kind="warning" id="text-height-note" title="Sticks up">
                This raised text sticks up above the organizer&apos;s top.
              </FieldNote>
            )}
          </>
        }
      ></EditField>
      {style != TextStyle.CUT && (
        <div className="span-all">
          <ColorSwatches
            id="text-color"
            label={style == TextStyle.EMBEDDED ? "Colour (must differ from the organizer)" : "Colour"}
            value={item.color ?? (style == TextStyle.EMBEDDED ? contrastingColorOf(organizerColor) : organizerColor)}
            exclude={style == TextStyle.EMBEDDED ? [organizerColor] : []}
            onChange={(color) => onItemChange({ ...item, color } as Item)}
            notes={
              <FieldNote>
                {style == TextStyle.EMBEDDED
                  ? "Exported as a separate body that sits in a pocket of the same shape, for a second filament."
                  : "Same colour as the organizer prints as one piece; another colour exports as a separate body."}
              </FieldNote>
            }
          ></ColorSwatches>
        </div>
      )}
      <>
        <h4 className="span-all mt-1 opacity-70 field-label-row">
          Position in the organizer
          <span className="field-notes">
            <FieldNote id="text-surface-note">
              Text lies flat on the organizer&apos;s top face, or on the floor of a tool cutout when its middle is over
              one. {surface?.onFloor ? "It is on a tool pocket's floor now." : ""}
            </FieldNote>
            {surface?.spans && (
              <FieldNote kind="warning" id="text-spans-warning" title="Over two heights">
                Part of this text is over a different height (a pocket edge or another depth zone), so it will be cut
                off or hang over a step. Move it fully onto one surface.
              </FieldNote>
            )}
          </span>
        </h4>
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
      </>
    </>
  );
};

export default TextItemEdit;
