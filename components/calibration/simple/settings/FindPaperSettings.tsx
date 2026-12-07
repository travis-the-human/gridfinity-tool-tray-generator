"use client";

import { Dictionary } from "@/app/dictionaries";
import Settings, { inSettings } from "@/lib/opencv/Settings";
import React from "react";
import SettingGroup from "./SettingGroup";
import StepSettingField from "../../fields/StepSettingField";
import blurStep from "@/lib/opencv/processor/steps/Blur";
import StepName from "@/lib/opencv/processor/steps/StepName";
import adaptiveThresholdStep from "@/lib/opencv/processor/steps/AdaptiveThreshold";
import bilateralFilterStep from "@/lib/opencv/processor/steps/BilateralFilter";
import extractPaperStep from "@/lib/opencv/processor/steps/ExtractPaper";
import CalibrationSettingStep from "./CalibrationSettingStep";
import { useStepChangeHandler } from "../../fields/ChangeHandler";
import findPaperOutlineStep from "@/lib/opencv/processor/steps/FindPaperOutline";
import { isQuadrilateral } from "@/lib/opencv/processor/ManualCorners";

const PIXEL_DIAMETER = "pixelDiameter";
const BLUR_WIDTH = "blurWidth";
const BLOCK_SIZE = "blockSize";
const PAPER_INDEX = "paperIndex";
const REFINE_MANUAL_CORNERS = "refineManualCorners";

type Props = {
  dictionary: Dictionary;
  settings: Settings;
  onSettingsChange: (settings: Settings) => void;
};

const FindPaperSettings = ({
  dictionary,
  settings,
  onSettingsChange,
}: Props) => {
  const onBilateralFilterChange = useStepChangeHandler(
    StepName.BILATERAL_FILTER,
    settings,
    onSettingsChange
  );

  const onBlurChange = useStepChangeHandler(
    StepName.BLUR,
    settings,
    onSettingsChange
  );
  const onThresholdChange = useStepChangeHandler(
    StepName.ADAPTIVE_THRESHOLD,
    settings,
    onSettingsChange
  );

  const onExtractPaperChange = useStepChangeHandler(
    StepName.EXTRACT_PAPER,
    settings,
    onSettingsChange
  );

  const onFindPaperOutlineChange = useStepChangeHandler(
    StepName.FIND_PAPER_OUTLINE,
    settings,
    onSettingsChange
  );

  const usesManualCorners = isQuadrilateral(
    settings[StepName.FIND_PAPER_OUTLINE]?.manualCorners
  );

  if (usesManualCorners) {
    return (
      <SettingGroup
        dictionary={dictionary}
        name="findPaper"
        settingStep={CalibrationSettingStep.FIND_PAPER}
        settings={settings}
      >
        <StepSettingField
          value={settings[StepName.FIND_PAPER_OUTLINE][REFINE_MANUAL_CORNERS]}
          name={REFINE_MANUAL_CORNERS}
          config={findPaperOutlineStep.config![REFINE_MANUAL_CORNERS]}
          onChange={onFindPaperOutlineChange(REFINE_MANUAL_CORNERS)}
          dictionary={dictionary}
        ></StepSettingField>
      </SettingGroup>
    );
  }

  return (
    <>
      <SettingGroup
        dictionary={dictionary}
        name="findPaper"
        settingStep={CalibrationSettingStep.FIND_PAPER}
        settings={settings}
      >
        {!inSettings(settings).isBilateralFilterDisabled() && (
          <StepSettingField
            value={settings[StepName.BILATERAL_FILTER][PIXEL_DIAMETER]}
            name={"bilateralFilterPixelDiameter"}
            config={bilateralFilterStep.config![PIXEL_DIAMETER]}
            onChange={onBilateralFilterChange(PIXEL_DIAMETER)}
            dictionary={dictionary}
          ></StepSettingField>
        )}
        <StepSettingField
          value={settings[StepName.BLUR][BLUR_WIDTH]}
          name={BLUR_WIDTH}
          config={blurStep.config![BLUR_WIDTH]}
          onChange={onBlurChange(BLUR_WIDTH)}
          dictionary={dictionary}
        ></StepSettingField>
        <StepSettingField
          value={settings[StepName.ADAPTIVE_THRESHOLD][BLOCK_SIZE]}
          name={BLOCK_SIZE}
          config={adaptiveThresholdStep.config![BLOCK_SIZE]}
          onChange={onThresholdChange(BLOCK_SIZE)}
          dictionary={dictionary}
        ></StepSettingField>
        <StepSettingField
          value={settings[StepName.EXTRACT_PAPER][PAPER_INDEX]}
          name={PAPER_INDEX}
          config={extractPaperStep.config![PAPER_INDEX]}
          onChange={onExtractPaperChange(PAPER_INDEX)}
          dictionary={dictionary}
        ></StepSettingField>
      </SettingGroup>
    </>
  );
};

export default FindPaperSettings;
