"use client";

import React, { useMemo } from "react";
import { useResultContext } from "../../ResultContext";
import Settings from "@/lib/opencv/Settings";
import StepName from "@/lib/opencv/processor/steps/StepName";
import { findStep } from "@/lib/opencv/StepResult";
import { paperDimensionsOf } from "@/lib/opencv/PaperSettings";
import { outlineSizeOf } from "@/lib/replicad/model/item/contour/CutoutFit";
import { mergeTargetsOf } from "@/lib/data/contour/MergeOutlines";
import { inSettings } from "@/lib/opencv/Settings";

type Props = {
  settings: Settings;
  value: number[];
  onChange: (value: number[]) => void;
  // Holes ("outline:hole") the user pocketed instead of keeping as islands.
  removedHoles: string[];
  onRemovedHolesChange: (value: string[]) => void;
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
const OutlineChooser = ({ settings, value, onChange, removedHoles, onRemovedHolesChange }: Props) => {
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
        holeSizes: (it.holes ?? []).map((hole) => {
          const s = outlineSizeOf(hole.points);
          return { width: s.width / pixelsPerMm, length: s.length / pixelsPerMm };
        }),
      };
    });
  }, [stepResults, settings]);

  const count = Math.max(objectOutlineImages.length, sizes.length);

  // Traced lines: an unticked outline touching a ticked one is pocketed
  // with it (see FilterObjects).
  const mergeTargets = useMemo(() => {
    const step = findStep(StepName.FIND_OBJECT_OUTLINES).in(stepResults);
    const image = pngSizeOf(step?.pngBuffer);
    const paper = settings[StepName.EXTRACT_PAPER]?.paperSettings;
    if (!inSettings(settings).isTracedLine() || !step?.contours || !image || !paper) return [];
    const pixelsPerMm = image.width / paperDimensionsOf(paper).width;
    return mergeTargetsOf(step.contours, value, 4 * pixelsPerMm);
  }, [stepResults, settings, value]);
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

  // Areas enclosed inside an outline: kept as raised islands (material left
  // standing) unless unticked, in which case they are pocketed too.
  const holeRows = (index: number) => {
    const holeSizes = sizes[index]?.holeSizes ?? [];
    if (holeSizes.length == 0) return null;
    return (
      <div className="flex flex-col ml-8 gap-0.5" id={`outline-holes-${index}`}>
        {holeSizes.map((hole, h) => {
          const key = `${index}:${h}`;
          const kept = !removedHoles.includes(key);
          return (
            <label
              key={key}
              className="flex flex-row items-center gap-2 text-sm px-2 py-0.5 rounded-md hover:bg-gray/30 cursor-pointer"
            >
              <input
                type="checkbox"
                className="w-4 h-4 hole-toggle"
                checked={kept}
                onChange={() =>
                  onRemovedHolesChange(
                    kept ? [...removedHoles, key] : removedHoles.filter((it) => it != key)
                  )
                }
              />
              <span className="grow">
                Inner area {h + 1}: {kept ? "kept as a raised island" : "pocketed with the rest"}
              </span>
              <span className="opacity-80">
                {hole.width.toFixed(1)} × {hole.length.toFixed(1)} mm
              </span>
            </label>
          );
        })}
      </div>
    );
  };

  if (count == 1) {
    return (
      <div id="outline-chooser" className="text-sm ml-4 mr-4 flex flex-col gap-1">
        <p>
          One outline found: <b>{describe(0)}</b>. It will be saved. (With
          several outlines, untick the ones you do not want here.)
        </p>
        {sizes[0]?.holes > 0 && (
          <p className="opacity-70">
            Untick an inner area to pocket it instead of leaving material
            standing there.
          </p>
        )}
        {holeRows(0)}
      </div>
    );
  }

  return (
    <div id="outline-chooser" className="flex flex-col w-full gap-1 px-4" onMouseLeave={() => setHighlightedOutline(undefined)}>
      <p className="text-sm opacity-70">
        Untick stray marks you do not want to save. An unticked area that
        touches a ticked outline (e.g. split off with a drawn line) is
        pocketed together with it. Hover a row to see it on the image.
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
          <span className="grow">
            Outline {index + 1}
            {!isSelected(index) && (
              <span className="text-xs opacity-70">
                {mergeTargets[index] != undefined
                  ? ` – pocketed with Outline ${mergeTargets[index]! + 1}`
                  : " – left out"}
              </span>
            )}
          </span>
          <span className="text-sm opacity-80">{describe(index)}</span>
        </label>
      )).flatMap((row, index) => [row, <React.Fragment key={`h${index}`}>{holeRows(index)}</React.Fragment>])}
    </div>
  );
};

export default OutlineChooser;
