import Settings, { inSettings } from "@/lib/opencv/Settings";
import { Dictionary } from "@/app/dictionaries";
import FindPaperSettings from "./settings/FindPaperSettings";
import CloseCornerSettings from "./settings/CloseCornersSettings";
import HoleAndSmoothSettings from "./settings/HoleSettings";
import FindObjectSettings from "./settings/FindObjectSettings";
import FilterObjectOutlines from "./settings/FilterObjectOutlines";
import PreferencesModal from "./preferences/PreferencesModal";
import OpenDetailedSettings from "./preferences/OpenDetailedSettings";
import StepName from "@/lib/opencv/processor/steps/StepName";
import CalibrationSettingStep from "./settings/CalibrationSettingStep";
import { isQuadrilateral } from "@/lib/opencv/processor/ManualCorners";
import TracedLineSettings from "./settings/TracedLineSettings";
import ReferenceSwitcher from "./settings/ReferenceSwitcher";
import Link from "next/link";

type Props = {
  dictionary: Dictionary;
  settings: Settings;
  onChange: (settings: Settings) => void;
  openDetailedSettings: () => void;
};

const SimpleSettingsEditor = ({
  dictionary,
  settings,
  onChange,
  openDetailedSettings,
}: Props) => {
  if (!settings) {
    return <></>;
  }

  return (
    <div>
      <div className="flex flex-row mb-2">
        <div className="grow">
          <h2 className="text-center p-2">
            {dictionary.calibration.simpleSettings.title}
          </h2>
        </div>
        <div className="mr-2 flex flex-row gap-1 items-center">
          {/* New tab, so the calibration in progress stays open. */}
          <Link
            id="settings-guide-link"
            href="/settings-guide"
            target="_blank"
            title="Settings guide: what each setting does (opens in a new tab)"
            className="w-8 h-8 rounded-full bg-black text-white dark:bg-white dark:text-black flex items-center justify-center font-bold"
          >
            ?
          </Link>
          <OpenDetailedSettings
            dictionary={dictionary}
            openDetailedSettings={openDetailedSettings}
          ></OpenDetailedSettings>
          <PreferencesModal
            dictionary={dictionary}
            settings={settings}
            onSettingsChanged={onChange}
          ></PreferencesModal>
        </div>
      </div>

      <ReferenceSwitcher
        dictionary={dictionary}
        settings={settings}
        onSettingsChange={onChange}
      />

      <div>
        {!inSettings(settings).isPaperDetectionSkipped() && (
          <>
            <FindPaperSettings
              dictionary={dictionary}
              settings={settings}
              onSettingsChange={onChange}
            />
            {!isQuadrilateral(
              settings[StepName.FIND_PAPER_OUTLINE]?.manualCorners
            ) && (
              <CloseCornerSettings
                dictionary={dictionary}
                settings={settings}
                onSettingsChange={onChange}
                stepName={StepName.CLOSE_CORNERS_PAPER}
                settingStep={CalibrationSettingStep.CLOSE_CORNERS_PAPER}
              />
            )}
          </>
        )}

        {inSettings(settings).isTracedLine() ? (
          <TracedLineSettings
            dictionary={dictionary}
            settings={settings}
            onSettingsChange={onChange}
          />
        ) : (
          <>
            <FindObjectSettings
              dictionary={dictionary}
              settings={settings}
              onSettingsChange={onChange}
            ></FindObjectSettings>
            <CloseCornerSettings
              dictionary={dictionary}
              settings={settings}
              onSettingsChange={onChange}
              stepName={StepName.CLOSE_CORNERS}
              settingStep={CalibrationSettingStep.CLOSE_CORNERS}
            />
            <HoleAndSmoothSettings
              dictionary={dictionary}
              settings={settings}
              onSettingsChange={onChange}
            />
          </>
        )}
        <FilterObjectOutlines
          dictionary={dictionary}
          settings={settings}
          onSettingsChange={onChange}
        ></FilterObjectOutlines>
      </div>
    </div>
  );
};

export default SimpleSettingsEditor;
