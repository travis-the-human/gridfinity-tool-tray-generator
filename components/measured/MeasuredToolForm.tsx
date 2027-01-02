"use client";

import { Dictionary } from "@/app/dictionaries";
import { Context } from "@/context/DetailsContext";
import useNavigationHistory from "@/context/NavigationHistory";
import {
  clampedRadius,
  MeasuredTool,
  measuredOutlineOf,
  measuredSheetOf,
} from "@/lib/data/contour/MeasuredTool";
import { defaultSettings } from "@/lib/opencv/Settings";
import StepName from "@/lib/opencv/processor/steps/StepName";
import Orientation from "@/lib/Orientation";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useEffect, useState } from "react";
import { useIndexedDB } from "react-indexed-db-hook";
import Button from "../Button";
import { useLengthUnit } from "@/lib/units/LengthUnit";
import UnitToggle from "../fields/UnitToggle";

type Props = {
  dictionary: Dictionary;
};

type Form = MeasuredTool & { name: string; thickness: number; pocketDepth: number };

const EMPTY: Form = { name: "", length: 100, width: 20, cornerRadius: 3, thickness: 25, pocketDepth: NaN };

const Field = ({
  id,
  label,
  value,
  onChange,
  hint,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  hint?: string;
}) => {
  const length = useLengthUnit();
  return (
    <label className="flex flex-col gap-1">
      <span className="text-sm font-semibold">
        {label} ({length.unit})
      </span>
      <input
        id={id}
        className="field-input h-9 min-h-9 px-2"
        type="number"
        min={0}
        step={length.step(0.5)}
        value={Number.isFinite(value) ? length.toUnit(value) : ""}
        onChange={(event) => onChange(length.fromUnit(parseFloat(event.target.value)))}
      ></input>
      {hint && <span className="text-xs opacity-70">{hint}</span>}
    </label>
  );
};

// Makes (or changes) a tool from typed-in sizes: a rectangle with rounded
// corners. It is saved like a traced tool and goes on to the pocket depths.
const MeasuredToolForm = ({ dictionary }: Props) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { getByID, add, update } = useIndexedDB("details");
  const { getHistory, clearHistory } = useNavigationHistory();
  const [record, setRecord] = useState<Context>();
  const [form, setForm] = useState<Form>(EMPTY);
  const units = useLengthUnit();
  const sizeLabel = `${units.toUnit(form.length)} × ${units.toUnit(form.width)} ${units.unit}`;
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const id = Number.parseInt(searchParams.get("id") ?? "");
    if (!Number.isFinite(id)) return;
    getByID(id).then((context: Context) => {
      if (!context?.measured) return;
      setRecord(context);
      setForm({
        ...context.measured,
        name: context.details?.name ?? "",
        thickness: context.details?.thickness ?? EMPTY.thickness,
        pocketDepth: context.details?.pocketDepth ?? NaN,
      });
    });
  }, [getByID, searchParams]);

  const set = (change: Partial<Form>) => setForm((current) => ({ ...current, ...change }));
  const errors = [
    !(form.length > 0) && "Enter the length.",
    !(form.width > 0) && "Enter the width.",
    !(form.cornerRadius >= 0) && "Enter a corner radius (0 for square corners).",
    !(form.thickness > 0) && "Enter the tool height.",
  ].filter(Boolean) as string[];
  const radius = clampedRadius(form);

  const leave = () => {
    const lastRoute = getHistory().pop();
    clearHistory();
    router.push(lastRoute ?? "/tools");
  };

  const save = async () => {
    if (errors.length > 0) return;
    setSaving(true);
    const measured: MeasuredTool = {
      length: form.length,
      width: form.width,
      cornerRadius: radius,
    };
    const sheet = measuredSheetOf(measured);
    const settings = defaultSettings();
    settings[StepName.EXTRACT_PAPER] = {
      ...settings[StepName.EXTRACT_PAPER],
      paperSettings: { width: sheet.width, height: sheet.height, orientation: Orientation.PORTRAIT },
    } as any;
    const sameSize =
      record?.measured &&
      record.measured.length == measured.length &&
      record.measured.width == measured.width &&
      record.measured.cornerRadius == measured.cornerRadius;
    const context: Context = {
      ...(record ?? {}),
      details: {
        name: form.name.trim() || `Tool ${sizeLabel}`,
        width: sheet.width,
        height: sheet.height,
        orientation: Orientation.PORTRAIT,
        thickness: form.thickness,
        pocketDepth: form.pocketDepth > 0 ? form.pocketDepth : undefined,
      },
      settings: record?.settings ?? settings,
      contours: [measuredOutlineOf(measured)],
      measured,
      addDate: record?.addDate ?? new Date(),
      // A new size means new split lines; the depths step starts afresh.
      zones: sameSize ? record?.zones : undefined,
    } as Context;
    if (!sameSize) context.settings = settings;
    const id = record?.id != undefined ? (await update(context), record.id) : await add(context);
    setSaving(false);
    router.push("/tool-depths?id=" + id);
  };

  // The drawing fits a 260 × 200 box whatever the proportions, and the box is
  // never narrower than the size label under it.
  const previewScale = Math.min(260 / (form.length || 1), 200 / (form.width || 1));
  const w = (form.length || 0) * previewScale;
  const h = (form.width || 0) * previewScale;
  const boxWidth = Math.max(w, sizeLabel.length * 7.5);

  return (
    <div id="measured-tool" className="p-4 max-w-3xl mx-auto w-full flex flex-col gap-4">
      <div>
        <h1 className="">{record ? "Change measured tool" : "Measured tool"}</h1>
        <p className="text-sm opacity-80">
          For tools that are hard to trace but easy to measure, such as ones that
          stand on edge in their pocket. Enter the size of the pocket&apos;s
          outline: a rectangle with rounded corners. Clearance is added later
          for each cutout, as for a traced tool. The pocket depths come next.
        </p>
      </div>
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex flex-col gap-3 md:w-1/2">
          <div className="flex flex-row items-center gap-2 text-sm">
            <span>Sizes in</span>
            <UnitToggle></UnitToggle>
          </div>
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold">Name</span>
            <input
              id="measured-name"
              className="field-input h-9 min-h-9 px-2"
              value={form.name}
              placeholder="e.g. Torque wrench"
              onChange={(event) => set({ name: event.target.value })}
            ></input>
          </label>
          <Field id="measured-length" label="Length" value={form.length} onChange={(length) => set({ length })}></Field>
          <Field id="measured-width" label="Width" value={form.width} onChange={(width) => set({ width })}></Field>
          <Field
            id="measured-radius"
            label="Corner radius"
            value={form.cornerRadius}
            onChange={(cornerRadius) => set({ cornerRadius })}
            hint={
              form.cornerRadius > radius + 1e-9
                ? `Limited to ${units.toUnit(radius)} ${units.unit}, half the width.`
                : "0 for square corners."
            }
          ></Field>
          <Field
            id="measured-thickness"
            label="Tool height"
            value={form.thickness}
            onChange={(thickness) => set({ thickness })}
            hint="How tall the tool stands lying down: how tall it is drawn standing in its pocket."
          ></Field>
          <Field
            id="measured-pocket-depth"
            label="Pocket depth"
            value={form.pocketDepth}
            onChange={(pocketDepth) => set({ pocketDepth })}
            hint="The ideal pocket depth, where the pocket starts (change it in the project, or set depths for parts of it next). Leave blank to start at the tool height."
          ></Field>
        </div>
        <div className="md:w-1/2 flex items-center justify-center border border-black/30 rounded-xl p-4 min-h-48">
          {errors.length == 0 ? (
            <svg
              id="measured-preview"
              className="max-w-full h-auto"
              width={boxWidth + 20}
              height={h + 40}
              viewBox={`-10 -10 ${boxWidth + 20} ${h + 40}`}
            >
              <rect
                x={(boxWidth - w) / 2}
                y={0}
                width={w}
                height={h}
                rx={radius * previewScale}
                style={{ fill: "var(--tool-fill)", stroke: "var(--view-edge)" }}
              ></rect>
              <text x={boxWidth / 2} y={h + 22} textAnchor="middle" fontSize={12} fill="currentColor">
                {sizeLabel}
              </text>
            </svg>
          ) : (
            <span className="text-sm opacity-70">Enter the sizes to see the outline.</span>
          )}
        </div>
      </div>
      {errors.length > 0 && (
        <ul id="measured-errors" className="text-sm text-red">
          {errors.map((it) => (
            <li key={it}>{it}</li>
          ))}
        </ul>
      )}
      <div className="flex flex-row gap-2">
        <Button className="w-auto" size="big" style="secondary" onClick={leave}>
          Cancel
        </Button>
        <Button
          id="save-measured-tool"
          className="grow"
          size="big"
          style={errors.length > 0 || saving ? "disabled" : "primary"}
          onClick={save}
        >
          Next: pocket depths
        </Button>
      </div>
    </div>
  );
};

export default MeasuredToolForm;
