"use client";

import { Dictionary } from "@/app/dictionaries";
import Settings from "@/lib/opencv/Settings";
import React from "react";
import SettingGroup from "./SettingGroup";
import StepSettingField from "../../fields/StepSettingField";
import StepName from "@/lib/opencv/processor/steps/StepName";
import CalibrationSettingStep from "./CalibrationSettingStep";
import OutlineChooser from "./OutlineChooser";
import { useStepChangeHandler } from "../../fields/ChangeHandler";

const OBJECT_INDEXES = "objectIndexes";

type Props = {
  dictionary: Dictionary;
  settings: Settings;
  onSettingsChange: (settings: Settings) => void;
};

const FilterObjectOutlines = ({
  dictionary,
  settings,
  onSettingsChange,
}: Props) => {
  const onChange = useStepChangeHandler(
    StepName.FILTER_OBJECTS,
    settings,
    onSettingsChange
  );

  return (
    <>
      <SettingGroup
        dictionary={dictionary}
        name="filterObjects"
        settingStep={CalibrationSettingStep.FILTER_OBJECTS}
        settings={settings}
      >
        <OutlineChooser
          settings={settings}
          value={settings[StepName.FILTER_OBJECTS]?.objectIndexes ?? []}
          onChange={(value) => onChange(OBJECT_INDEXES)(value as any)}
          removedHoles={settings[StepName.FILTER_OBJECTS]?.removedHoles ?? []}
          onRemovedHolesChange={(value) =>
            onSettingsChange({
              ...settings,
              [StepName.FILTER_OBJECTS]: {
                ...settings[StepName.FILTER_OBJECTS],
                removedHoles: value,
              },
            })
          }
        ></OutlineChooser>
      </SettingGroup>
    </>
  );
};

export default FilterObjectOutlines;
