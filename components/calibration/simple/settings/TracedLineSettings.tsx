"use client";

import { Dictionary } from "@/app/dictionaries";
import Settings from "@/lib/opencv/Settings";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import SettingGroup from "./SettingGroup";
import StepSettingField from "../../fields/StepSettingField";
import StepName from "@/lib/opencv/processor/steps/StepName";
import CalibrationSettingStep from "./CalibrationSettingStep";
import traceInkStep from "@/lib/opencv/processor/steps/TraceInk";
import {
  LOCAL_CONTRAST,
  MAX_STROKE_WIDTH,
  MarkerType,
} from "@/lib/opencv/trace/TracedLine";
import { paperDimensionsOf } from "@/lib/opencv/PaperSettings";
import {
  colorNameOf,
  dominantMarkerColorOf,
  sampleMarkerColorAt,
} from "@/lib/opencv/trace/MarkerColor";
import { findStep } from "@/lib/opencv/StepResult";
import { decodePngToImageData } from "@/lib/utils/ImagePng";
import { useResultContext } from "../../ResultContext";
import { InkStroke, InkTool } from "@/lib/opencv/trace/InkStroke";
import { useSettingStepContext } from "../SettingStepContext";
import HelpTip from "@/components/HelpTip";

const FIELDS = [
  "markerType",
  "markerColor",
  "hueTolerance",
  "minSaturation",
  "darkThreshold",
  "minStrokeWidth",
  "gapClosing",
  "lineOffset",
  "smoothing",
];

// What each setting does, when to change it and which way.
const HELP: { [name: string]: string } = {
  markerType:
    "Automatic finds the boldest colour on the page and follows it; if the page has no clear colour it looks for dark ink instead. Choose Coloured or Black / dark to force one. A coloured marker is best: grid lines, shadows and the tool itself are then ignored.",
  markerColor:
    "The colour of your marker (Coloured marker only). Click the swatch to choose, or use the eyedropper and click the line on the image. Switching to Coloured starts from the colour Automatic found.",
  hueTolerance:
    "How far a pixel's colour may be from the marker colour, in degrees round the colour wheel. Raise it if parts of the line are missed (warm light, worn marker); lower it if other coloured things are picked up. 20–40° suits most markers.",
  minSaturation:
    "How colourful a pixel must be to count as ink (0 = grey, 255 = pure colour). Lower it for pale or dried-out markers and dim photos; raise it if paper, wood or shadows are picked up.",
  darkThreshold:
    "Black / dark marker only: how much darker than the surrounding paper the ink must be. Raise it if shadows or grid lines are picked up; lower it if a faint line is missed.",
  minStrokeWidth:
    "Lines thinner than this are ignored: grid lines, pencil, printed text. Keep it below the width of your marker line (a fine-tip marker draws about 0.5–1 mm).",
  gapClosing:
    "Bridges breaks in the line up to this size, so a line with small gaps still closes. Raise it when you see “line is not closed”; too much can join lines that should stay apart.",
  lineOffset:
    "Grows (+) or shrinks (−) the outline after tracing. Use − if the pen sat away from the tool (thick nib or a tilted pen) and the outline comes out too big; + for a looser fit. The editor adds its own pocket clearance as well.",
  smoothing:
    "Evens out hand wobble. 0.2–0.5 mm removes jitter and keeps corners; higher values (up to 10 mm) round off small details and corners.",
};

type Props = {
  dictionary: Dictionary;
  settings: Settings;
  onSettingsChange: (settings: Settings) => void;
};

// Replaces the object detection settings when the image is a traced line.
const TracedLineSettings = ({ dictionary, settings, onSettingsChange }: Props) => {
  const { stepResults, imagePicker, setImagePicker, setInkEditor } = useResultContext();
  const { settingStep } = useSettingStepContext();
  const stepSettings = settings[StepName.TRACE_INK];
  const [page, setPage] = useState<ImageData>();
  const [tool, setTool] = useState<InkTool>();
  const [widths, setWidths] = useState<{ [tool in InkTool]: number }>({
    [InkTool.LINE]: 2,
    [InkTool.PENCIL]: 2,
    [InkTool.ERASER]: 4,
  });
  const [selectedStroke, setSelectedStroke] = useState<number>();
  // Tool axis found from the outline (degrees), shown and used as the start.
  const [autoAngle, setAutoAngle] = useState<number>();
  const strokes: InkStroke[] = stepSettings?.strokes ?? NO_STROKES;
  // Latest settings for the overlay's callbacks.
  const latest = useRef({ settings, stepSettings, onSettingsChange });
  latest.current = { settings, stepSettings, onSettingsChange };
  const drawingOpen = settingStep == CalibrationSettingStep.FIND_OBJECT && !!stepSettings;

  // The squared-up page, for the detected colour and the eyedropper.
  const pageBuffer = useMemo(
    () => findStep(StepName.EXTRACT_PAPER).in(stepResults)?.pngBuffer,
    [stepResults]
  );
  useEffect(() => {
    if (!pageBuffer || pageBuffer.byteLength == 0) return;
    let cancelled = false;
    decodePngToImageData(pageBuffer).then(
      (image) => !cancelled && setPage(image),
      () => undefined
    );
    return () => {
      cancelled = true;
    };
  }, [pageBuffer]);

  const minSaturation = stepSettings?.minSaturation ?? 60;
  const paper = settings[StepName.EXTRACT_PAPER]?.paperSettings;
  const detected = useMemo(() => {
    if (!page) return undefined;
    // Wider than ~6 mm is not a marker line (see MAX_STROKE_WIDTH).
    const pixelsPerMm = paper
      ? page.width / paperDimensionsOf(paper).width
      : page.width / 210;
    const window = Math.max(9, Math.round(2 * MAX_STROKE_WIDTH * pixelsPerMm));
    return dominantMarkerColorOf(page.data, page.width, page.height, minSaturation, window, LOCAL_CONTRAST);
  }, [page, minSaturation, paper]);

  const paperWidth = paper ? paperDimensionsOf(paper).width : undefined;
  const pixelsPerMm = page && paperWidth ? page.width / paperWidth : paper ? undefined : 1;
  const onStrokesChange = useCallback((next: InkStroke[]) => {
    const { settings, stepSettings, onSettingsChange } = latest.current;
    onSettingsChange({ ...settings, [StepName.TRACE_INK]: { ...stepSettings, strokes: next } });
  }, []);
  // The overlay on the image draws and edits the strokes while this step is open.
  useEffect(() => {
    if (!drawingOpen) {
      setInkEditor(undefined);
      return;
    }
    setInkEditor({
      tool,
      widthMm: tool ? widths[tool] : widths[InkTool.LINE],
      pixelsPerMm,
      strokes,
      onChange: onStrokesChange,
      selected: selectedStroke != undefined && selectedStroke < strokes.length ? selectedStroke : undefined,
      onSelect: setSelectedStroke,
      axisAngle: stepSettings?.axisAngle,
      onAutoAxis: setAutoAngle,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawingOpen, tool, widths, pixelsPerMm, strokes, selectedStroke, onStrokesChange, stepSettings?.axisAngle]);
  useEffect(() => () => setInkEditor(undefined), []); // eslint-disable-line react-hooks/exhaustive-deps
  // Leaving the step puts the tool down.
  useEffect(() => {
    if (!drawingOpen) setTool(undefined);
  }, [drawingOpen]);

  if (!stepSettings) return <></>;

  const update = (changes: { [key: string]: any }) =>
    onSettingsChange({
      ...settings,
      [StepName.TRACE_INK]: { ...stepSettings, ...changes },
    });

  const onFieldChange = (name: string) => (value: any) => {
    // Switching to a coloured marker starts from the detected colour.
    if (name == "markerType" && value == MarkerType.COLOR && detected) {
      update({ markerType: value, markerColor: detected.hex });
    } else {
      update({ [name]: value });
    }
  };

  const startEyedropper = () =>
    setImagePicker((point) => {
      if (!page) return;
      const hex = sampleMarkerColorAt(
        page.data,
        page.width,
        page.height,
        point.x * page.width,
        point.y * page.height,
        Math.max(3, Math.round(page.width / 300))
      );
      update({ markerType: MarkerType.COLOR, markerColor: hex });
    }, true);

  const markerType = stepSettings.markerType as MarkerType;
  const chooseTool = (next: InkTool) => {
    setImagePicker(undefined);
    setTool(tool == next ? undefined : next);
  };
  const selected = selectedStroke != undefined && selectedStroke < strokes.length ? selectedStroke : undefined;
  const toolButton = (id: string, which: InkTool, label: string, title: string) => (
    <button
      id={id}
      type="button"
      title={title}
      className={
        "px-2 py-0.5 rounded-md border text-xs " +
        (tool == which ? "bg-black text-white dark:bg-white dark:text-black" : "border-black dark:border-white")
      }
      onClick={() => chooseTool(which)}
    >
      {label}
    </button>
  );

  return (
    <SettingGroup
      dictionary={dictionary}
      name="tracedLine"
      settingStep={CalibrationSettingStep.FIND_OBJECT}
      settings={settings}
    >
      <div id="marker-status" className="flex flex-row flex-wrap items-center gap-2 text-sm mx-4 mb-1">
        {markerType == MarkerType.AUTO &&
          (detected ? (
            <>
              <span className="size-4 rounded-sm border border-black/30" style={{ background: detected.hex }}></span>
              <span>
                Following the <b>{colorNameOf(detected.hex)}</b> line ({detected.hex}).
              </span>
            </>
          ) : (
            <span>No coloured line found: looking for dark ink.</span>
          ))}
        {markerType == MarkerType.COLOR && (
          <>
            <span className="size-4 rounded-sm border border-black/30" style={{ background: stepSettings.markerColor }}></span>
            <span>
              Looking for a <b>{colorNameOf(stepSettings.markerColor)}</b> line.
              {detected && colorNameOf(detected.hex) != colorNameOf(stepSettings.markerColor)
                ? ` The page's main colour looks ${colorNameOf(detected.hex)}.`
                : ""}
            </span>
          </>
        )}
        {markerType == MarkerType.DARK && <span>Looking for dark ink.</span>}
        <button
          id="marker-eyedropper"
          type="button"
          className={
            "ml-auto px-2 py-0.5 rounded-md border text-xs whitespace-nowrap " +
            (imagePicker ? "bg-black text-white dark:bg-white dark:text-black" : "border-black dark:border-white")
          }
          disabled={!page}
          onClick={() => {
            setTool(undefined);
            imagePicker ? setImagePicker(undefined) : startEyedropper();
          }}
          title="Click, then click the marker line on the image"
        >
          {imagePicker ? "Click the line…" : "Pick colour from image"}
        </button>
      </div>
      {FIELDS.map((name) => {
        const config = traceInkStep.config![name];
        if (config.display && !config.display(settings, StepName.TRACE_INK)) {
          return null;
        }
        return (
          <div key={name} className="flex flex-row items-center gap-1 pr-4">
            <div className="grow">
              <StepSettingField
                value={stepSettings[name]}
                name={name}
                config={config}
                onChange={onFieldChange(name)}
                dictionary={dictionary}
              ></StepSettingField>
            </div>
            <HelpTip id={`help-${name}`}>{HELP[name]}</HelpTip>
          </div>
        );
      })}
      <div id="draw-on-outline" className="mx-4 mt-3 pt-2 border-t border-black/20 dark:border-white/30 text-sm flex flex-col gap-2">
        <div className="flex flex-row items-center gap-1">
          <b className="grow">Draw on the outline</b>
          <HelpTip id="help-draw">
            Drawn lines count as marker ink. Draw across a gap (for example
            between the tips of pliers jaws) to close it, so the area inside
            becomes its own outline that you can pocket or keep in &quot;Choose
            outlines&quot;. Use the eraser to rub out parts of the traced line
            you don&apos;t want, then redraw them with the line or pencil.
            Straight lines have round handles at their ends: drag them to
            adjust. With no tool chosen, click a drawn stroke to select it and
            press Delete to remove it. Esc cancels.
          </HelpTip>
        </div>
        <div className="flex flex-row flex-wrap items-center gap-2">
          {toolButton("draw-line", InkTool.LINE, "Line", "Drag (or click twice) on the image to draw a straight line")}
          {toolButton("draw-pencil", InkTool.PENCIL, "Pencil", "Drag on the image to draw freehand")}
          {toolButton("draw-eraser", InkTool.ERASER, "Eraser", "Drag over the traced line to rub it out")}
          <button
            id="draw-undo"
            type="button"
            className="px-2 py-0.5 rounded-md border border-black dark:border-white text-xs"
            disabled={strokes.length == 0}
            onClick={() => {
              setSelectedStroke(undefined);
              onStrokesChange(strokes.slice(0, -1));
            }}
          >
            Undo
          </button>
          <button
            id="draw-delete"
            type="button"
            className="px-2 py-0.5 rounded-md border border-black dark:border-white text-xs"
            disabled={selected == undefined}
            onClick={() => {
              onStrokesChange(strokes.filter((_, i) => i != selected));
              setSelectedStroke(undefined);
            }}
          >
            Delete selected
          </button>
          <button
            id="draw-clear"
            type="button"
            className="px-2 py-0.5 rounded-md border border-black dark:border-white text-xs"
            disabled={strokes.length == 0}
            onClick={() => {
              setSelectedStroke(undefined);
              onStrokesChange([]);
            }}
          >
            Clear
          </button>
        </div>
        <div className="flex flex-row flex-wrap items-center gap-3">
          <label className="flex flex-row items-center gap-1">
            {tool == InkTool.ERASER ? "Eraser" : tool == InkTool.PENCIL ? "Pencil" : "Line"} width (mm)
            <input
              id="draw-width"
              type="number"
              min={0.5}
              max={30}
              step={0.5}
              value={widths[tool ?? InkTool.LINE]}
              onChange={(e) =>
                Number(e.target.value) > 0 &&
                setWidths({ ...widths, [tool ?? InkTool.LINE]: Number(e.target.value) })
              }
              className="w-16 border rounded px-1 bg-white dark:bg-black"
            />
          </label>
          <span id="draw-count" className="opacity-70">
            {strokes.length == 0
              ? "Nothing drawn."
              : `${strokes.length} stroke${strokes.length == 1 ? "" : "s"} drawn.`}
          </span>
        </div>
        <p id="draw-hint" className="text-xs opacity-70">
          {tool == InkTool.LINE
            ? "Drag on the image, or click the start and then the end. Drag the round end handles to adjust."
            : tool == InkTool.PENCIL
            ? "Drag on the image to draw."
            : tool == InkTool.ERASER
            ? "Drag over the traced line to rub it out; erased areas show white."
            : "Choose a tool, then draw on the image. Panning is paused while a tool is chosen; the mouse wheel still zooms."}
        </p>
      </div>
      <div id="tool-axis" className="flex flex-col gap-2 text-sm mx-4 mt-2 mb-1 border-t border-black/20 dark:border-white/20 pt-2">
        <div className="font-semibold">Tool axis</div>
        <p className="text-xs opacity-70">
          The dashed grey line on the image. It is found from the outline the same way as on the pocket
          depths page; nudge it for odd shapes.
        </p>
        <div className="flex flex-row flex-wrap items-center gap-1">
          <span id="tool-axis-angle" className="font-mono w-20">
            {stepSettings.axisAngle != undefined
              ? `${stepSettings.axisAngle.toFixed(1)}°`
              : autoAngle != undefined
              ? `${autoAngle.toFixed(1)}° (auto)`
              : "Auto"}
          </span>
          {[-1, -0.1, 0.1, 1].map((delta) => (
            <button
              key={delta}
              id={`tool-axis-${delta > 0 ? "plus" : "minus"}-${Math.abs(delta) == 1 ? "1" : "01"}`}
              type="button"
              className="px-2 py-0.5 rounded-md border border-black dark:border-white text-xs"
              onClick={() => update({ axisAngle: Math.round(((stepSettings.axisAngle ?? autoAngle ?? 0) + delta + 180) * 10) / 10 % 180 })}
            >
              {delta > 0 ? "+" : "−"}
              {Math.abs(delta)}°
            </button>
          ))}
          <button
            id="tool-axis-0"
            type="button"
            className="px-2 py-0.5 rounded-md border border-black dark:border-white text-xs"
            onClick={() => update({ axisAngle: 0 })}
          >
            Along X
          </button>
          <button
            id="tool-axis-turn-90"
            type="button"
            className="px-2 py-0.5 rounded-md border border-black dark:border-white text-xs"
            onClick={() => update({ axisAngle: ((stepSettings.axisAngle ?? autoAngle ?? 0) + 90) % 180 })}
          >
            Turn 90°
          </button>
          <button
            id="tool-axis-auto"
            type="button"
            className="px-2 py-0.5 rounded-md border border-black dark:border-white text-xs"
            onClick={() => update({ axisAngle: undefined })}
          >
            Find again
          </button>
        </div>
        <div className="font-semibold mt-1">Make symmetric</div>
        <p className="text-xs opacity-70">
          Mirrors the outline about the tool axis (X) or the line across it (Y), through the middle of the
          tool, and keeps both: nothing traced is lost, so a lopsided trace comes out even. A hole stays
          where both sides have one.
        </p>
        <div className="flex flex-row flex-wrap items-center gap-1">
          {([
            ["none", "Off"],
            ["along", "Mirror about X (tool axis)"],
            ["across", "Mirror about Y (across)"],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              id={`symmetry-${value}`}
              type="button"
              className={
                "px-2 py-0.5 rounded-md border text-xs " +
                ((stepSettings.symmetry ?? "none") == value
                  ? "bg-black text-white dark:bg-white dark:text-black"
                  : "border-black dark:border-white")
              }
              // The mirror uses the axis on screen: an automatic one is kept as set.
              onClick={() =>
                update({ symmetry: value, axisAngle: value == "none" ? stepSettings.axisAngle : stepSettings.axisAngle ?? autoAngle })
              }
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </SettingGroup>
  );
};

const NO_STROKES: InkStroke[] = [];

export default TracedLineSettings;
