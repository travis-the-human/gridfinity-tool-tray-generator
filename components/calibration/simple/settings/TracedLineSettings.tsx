"use client";

import { Dictionary } from "@/app/dictionaries";
import Settings from "@/lib/opencv/Settings";
import React, { useEffect, useMemo, useState } from "react";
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
    "Evens out hand wobble. 0.2–0.5 mm removes jitter and keeps corners; higher values round off small details.",
};

type Props = {
  dictionary: Dictionary;
  settings: Settings;
  onSettingsChange: (settings: Settings) => void;
};

// Replaces the object detection settings when the image is a traced line.
const TracedLineSettings = ({ dictionary, settings, onSettingsChange }: Props) => {
  const { stepResults, imagePicker, setImagePicker } = useResultContext();
  const stepSettings = settings[StepName.TRACE_INK];
  const [page, setPage] = useState<ImageData>();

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
    });

  const markerType = stepSettings.markerType as MarkerType;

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
          onClick={() => (imagePicker ? setImagePicker(undefined) : startEyedropper())}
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
    </SettingGroup>
  );
};

export default TracedLineSettings;
