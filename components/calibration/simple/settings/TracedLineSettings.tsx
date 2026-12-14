"use client";

import { Dictionary } from "@/app/dictionaries";
import Settings from "@/lib/opencv/Settings";
import React from "react";
import SettingGroup from "./SettingGroup";
import StepSettingField from "../../fields/StepSettingField";
import StepName from "@/lib/opencv/processor/steps/StepName";
import CalibrationSettingStep from "./CalibrationSettingStep";
import { useStepChangeHandler } from "../../fields/ChangeHandler";
import traceInkStep from "@/lib/opencv/processor/steps/TraceInk";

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

type Props = {
  dictionary: Dictionary;
  settings: Settings;
  onSettingsChange: (settings: Settings) => void;
};

// Replaces the object detection settings when the image is a traced line.
const TracedLineSettings = ({ dictionary, settings, onSettingsChange }: Props) => {
  const onChange = useStepChangeHandler(
    StepName.TRACE_INK,
    settings,
    onSettingsChange
  );
  const stepSettings = settings[StepName.TRACE_INK];
  if (!stepSettings) return <></>;

  return (
    <SettingGroup
      dictionary={dictionary}
      name="tracedLine"
      settingStep={CalibrationSettingStep.FIND_OBJECT}
      settings={settings}
    >
      {FIELDS.map((name) => {
        const config = traceInkStep.config![name];
        if (config.display && !config.display(settings, StepName.TRACE_INK)) {
          return null;
        }
        return (
          <StepSettingField
            key={name}
            value={stepSettings[name]}
            name={name}
            config={config}
            onChange={onChange(name)}
            dictionary={dictionary}
          ></StepSettingField>
        );
      })}
    </SettingGroup>
  );
};

export default TracedLineSettings;
