"use client";

import React, { ChangeEvent, MouseEvent, useMemo, useState } from "react";
import EditField from "../../../EditField";
import Item from "@/lib/replicad/model/Item";
import Contour from "@/lib/replicad/model/item/contour/Contour";
import CutoutParams, {
  fingerPullSettingsOf,
} from "@/lib/replicad/model/item/contour/CutoutParams";
import {
  nearestPositionOn,
  pullPlacementOf,
} from "@/lib/replicad/model/item/contour/FingerPull";
import { queryContourList } from "@/lib/data/contour/ContourPoints";
import { outlineSizeOf } from "@/lib/replicad/model/item/contour/CutoutFit";

type Props = {
  item: Item & Contour;
  cutout: CutoutParams;
  // Material left under the deepest point of the pulls, in mm (undefined
  // when the organizer is unknown).
  floorLeft?: number;
  onChange: (changes: Partial<CutoutParams>) => void;
};

const VIEW = 220;
const PAD = 26;

// Finger pulls: click the outline to add a slot there, click a slot to
// remove it. The slots reach under the tool so a finger can lift it out.
const FingerPullEdit = ({ item, cutout, floorLeft, onChange }: Props) => {
  const settings = fingerPullSettingsOf(cutout);
  const [hover, setHover] = useState<number>();

  const outline = useMemo(() => {
    const { findLargestContourOf } = queryContourList(item.points);
    return findLargestContourOf().contour.points;
  }, [item.points]);

  const frame = useMemo(() => {
    const xs = outline.map((it) => it.x);
    const ys = outline.map((it) => it.y);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const size = outlineSizeOf(outline);
    const scale = (VIEW - 2 * PAD) / Math.max(size.width, size.length, 1);
    const height = Math.max(80, size.length * scale + 2 * PAD);
    // SVG y grows downwards; the model's y grows upwards.
    const toView = (p: { x: number; y: number }) => ({
      x: PAD + (p.x - minX) * scale,
      y: height - PAD - (p.y - minY) * scale,
    });
    const toModel = (x: number, y: number) => ({
      x: (x - PAD) / scale + minX,
      y: (height - PAD - y) / scale + minY,
    });
    return { scale, height, toView, toModel };
  }, [outline]);

  const path = outline
    .map((p, i) => {
      const v = frame.toView(p);
      return `${i == 0 ? "M" : "L"}${v.x.toFixed(1)},${v.y.toFixed(1)}`;
    })
    .join(" ") + " Z";

  const pointerPosition = (event: MouseEvent<SVGSVGElement>) => {
    const svg = event.currentTarget;
    const rect = svg.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * VIEW;
    const y = ((event.clientY - rect.top) / rect.height) * frame.height;
    return nearestPositionOn(outline, frame.toModel(x, y));
  };

  const onClick = (event: MouseEvent<SVGSVGElement>) => {
    const hit = pointerPosition(event);
    // Clicking an existing slot removes it.
    const existing = settings.positions.findIndex((position) => {
      const a = pullPlacementOf(outline, position).edge;
      const b = pullPlacementOf(outline, hit.position).edge;
      return Math.hypot(a.x - b.x, a.y - b.y) < settings.width / 2;
    });
    if (existing >= 0) {
      onChange({ fingerPulls: settings.positions.filter((_, i) => i != existing) });
    } else if (hit.distance * frame.scale < 14) {
      onChange({
        fingerPulls: [...settings.positions, Math.round(hit.position * 10000) / 10000],
      });
    }
  };

  const slotShape = (position: number, preview = false) => {
    const { edge, normal } = pullPlacementOf(outline, position);
    const shift = (settings.reach - settings.inset) / 2;
    const center = frame.toView({
      x: edge.x + normal.x * (cutout.clearance + shift),
      y: edge.y + normal.y * (cutout.clearance + shift),
    });
    const length = Math.max(settings.width, settings.reach + settings.inset) * frame.scale;
    const width = settings.width * frame.scale;
    // Rotate in view space (y flipped).
    const angle = (Math.atan2(-normal.y, normal.x) * 180) / Math.PI;
    return (
      <rect
        key={`${position}-${preview}`}
        x={center.x - length / 2}
        y={center.y - width / 2}
        width={length}
        height={width}
        rx={width / 2}
        transform={`rotate(${angle} ${center.x} ${center.y})`}
        fill={preview ? "rgba(245,158,11,0.35)" : "rgba(218,65,103,0.55)"}
        stroke={preview ? "#f59e0b" : "#DA4167"}
        strokeWidth={1}
      />
    );
  };

  const numberChange = (name: keyof CutoutParams) => (event: ChangeEvent<HTMLInputElement>) => {
    const value = Number.parseFloat(event.target.value);
    if (Number.isFinite(value) && value >= 0) onChange({ [name]: value });
  };

  const tooDeep = floorLeft != undefined && settings.positions.length > 0 && floorLeft < 1;

  return (
    <>
      <div
        className="span-all gap-3 items-start"
        style={{ display: "flex", flexDirection: "row" }}
        id="finger-pull-editor"
      >
        <svg
          viewBox={`0 0 ${VIEW} ${frame.height}`}
          width={VIEW}
          height={frame.height}
          className="shrink-0 rounded-md border border-black/20 dark:border-white/30 bg-white dark:bg-black cursor-crosshair"
          onClick={onClick}
          onMouseMove={(event) => {
            const hit = pointerPosition(event);
            setHover(hit.distance * frame.scale < 14 ? hit.position : undefined);
          }}
          onMouseLeave={() => setHover(undefined)}
        >
          <path d={path} fill="rgba(18,150,182,0.12)" stroke="#1296b6" strokeWidth={1.5} />
          {settings.positions.map((position) => slotShape(position))}
          {hover != undefined && slotShape(hover, true)}
        </svg>
        <div className="text-xs flex flex-col gap-1">
          <p>
            <b>Finger pulls</b> are slots across the pocket edge that go{" "}
            {settings.extraDepth} mm below the floor, so a finger can get beside and
            under the tool to lift it out.
          </p>
          <p className="opacity-70">
            Click the outline to add one; click a slot to remove it.
            {settings.positions.length > 0 ? ` ${settings.positions.length} placed.` : ""}
          </p>
          {tooDeep && (
            <p className="text-red" id="finger-pull-warning">
              The pulls reach the bottom of the organizer: reduce the depth below
              the floor or the pocket depth, or make the organizer taller.
            </p>
          )}
          {settings.positions.length > 0 && (
            <button
              type="button"
              className="self-start underline opacity-80"
              onClick={() => onChange({ fingerPulls: [] })}
            >
              Remove all
            </button>
          )}
        </div>
      </div>
      <EditField
        value={settings.width}
        onChange={numberChange("pullWidth")}
        label={"Pull width (mm)"}
        name={"pullWidth"}
        numberRange={{ min: 5, max: 60, step: 0.5 }}
        tooltip="Width of each slot; 18-22 mm suits most fingers"
      ></EditField>
      <EditField
        value={settings.reach}
        onChange={numberChange("pullReach")}
        label={"Reach outside (mm)"}
        name={"pullReach"}
        numberRange={{ min: 0, max: 60, step: 0.5 }}
        tooltip="How far the slot extends outside the pocket edge"
      ></EditField>
      <EditField
        value={settings.inset}
        onChange={numberChange("pullInset")}
        label={"Reach under tool (mm)"}
        name={"pullInset"}
        numberRange={{ min: 0, max: 60, step: 0.5 }}
        tooltip="How far the slot extends in under the tool"
      ></EditField>
      <EditField
        value={settings.extraDepth}
        onChange={numberChange("pullExtraDepth")}
        label={"Below floor (mm)"}
        name={"pullExtraDepth"}
        numberRange={{ min: 0, max: 40, step: 0.5 }}
        tooltip="How much deeper than the pocket floor the slot goes, so a finger tip gets under the tool"
      ></EditField>
    </>
  );
};

export default FingerPullEdit;
