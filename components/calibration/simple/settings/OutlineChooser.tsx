"use client";

import React, { useMemo } from "react";
import { useResultContext } from "../../ResultContext";
import Settings from "@/lib/opencv/Settings";
import StepName from "@/lib/opencv/processor/steps/StepName";
import { findStep } from "@/lib/opencv/StepResult";
import { paperDimensionsOf } from "@/lib/opencv/PaperSettings";
import { outlineSizeOf } from "@/lib/replicad/model/item/contour/CutoutFit";

type Props = {
  settings: Settings;
  value: number[];
  onChange: (value: number[]) => void;
};

// Width and height of a PNG, from its header.
const pngSizeOf = (buffer?: ArrayBuffer) => {
  if (!buffer || buffer.byteLength < 24) return undefined;
  const view = new DataView(buffer);
  return { width: view.getUint32(16), height: view.getUint32(20) };
};

// "Choose outlines": every closed outline found, with its size. Untick
// stray marks so they are not saved. Hovering a row shows that outline
// alone on the image.
const OutlineChooser = ({ settings, value, onChange }: Props) => {
  const { stepResults, objectOutlineImages, setHighlightedOutline } = useResultContext();

  const sizes = useMemo(() => {
    const step = findStep(StepName.FIND_OBJECT_OUTLINES).in(stepResults);
    const image = pngSizeOf(step?.pngBuffer);
    const paper = settings[StepName.EXTRACT_PAPER]?.paperSettings;
    if (!step?.contours || !image || !paper) return [];
    const { width, height } = paperDimensionsOf(paper);
    const pixelsPerMm = Math.min(image.width / width, image.height / height);
    return step.contours.map((it) => {
      const size = outlineSizeOf(it.outline.points);
      return {
        width: size.width / pixelsPerMm,
        length: size.length / pixelsPerMm,
        holes: it.holes?.length ?? 0,
      };
    });
  }, [stepResults, settings]);

  const count = Math.max(objectOutlineImages.length, sizes.length);
  const isSelected = (index: number) => value.length == 0 || value.includes(index);
  const toggle = (index: number) => {
    const all = Array.from({ length: count }, (_, i) => i);
    const current = value.length == 0 ? all : value;
    const next = current.includes(index)
      ? current.filter((it) => it != index)
      : [...current, index].sort((a, b) => a - b);
    // At least one outline must stay.
    if (next.length > 0) onChange(next.length == count ? [] : next);
  };

  if (count == 0) {
    return <p className="text-sm opacity-70 ml-4">No outline found yet.</p>;
  }

  const describe = (index: number) => {
    const size = sizes[index];
    if (!size) return "";
    const holes = size.holes > 0 ? `, ${size.holes} hole${size.holes > 1 ? "s" : ""}` : "";
    return `${size.width.toFixed(1)} × ${size.length.toFixed(1)} mm${holes}`;
  };

  if (count == 1) {
    return (
      <p id="outline-chooser" className="text-sm ml-4 mr-4">
        One outline found: <b>{describe(0)}</b>. It will be saved. (With
        several outlines, untick the ones you do not want here.)
      </p>
    );
  }

  return (
    <div id="outline-chooser" className="flex flex-col w-full gap-1 px-4" onMouseLeave={() => setHighlightedOutline(undefined)}>
      <p className="text-sm opacity-70">
        Untick stray marks or outlines you do not want to save. Hover a row
        to see it on the image.
      </p>
      {Array.from({ length: count }, (_, index) => (
        <label
          key={index}
          className="flex flex-row items-center gap-2 rounded-md px-2 py-1 hover:bg-gray/30 cursor-pointer"
          onMouseEnter={() => setHighlightedOutline(index)}
        >
          <input
            type="checkbox"
            checked={isSelected(index)}
            onChange={() => toggle(index)}
            className="w-5 h-5"
          />
          <span className="grow">Outline {index + 1}</span>
          <span className="text-sm opacity-80">{describe(index)}</span>
        </label>
      ))}
    </div>
  );
};

export default OutlineChooser;
