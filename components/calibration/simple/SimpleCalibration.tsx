"use client";

import { Dictionary } from "@/app/dictionaries";
import SimpleSettingsEditor from "./SimpleSettingsEditor";
import Settings from "@/lib/opencv/Settings";
import { useDetails } from "@/context/DetailsContext";
import { ReactNode } from "react";
import ExportFileButtons from "./ExportFileButtons";
import { SettingStepProvider } from "./SettingStepContext";
import { OutlineImageSelector } from "./image/OutlineImageSelector";

type Props = {
  dictionary: Dictionary;
  settings: Settings;
  openDetailedSettings: () => void;
  children: ReactNode;
};

const SimpleCalibration = ({
  dictionary,
  settings,
  openDetailedSettings,
  children,
}: Props) => {
  const { detailsContext, setDetailsContext } = useDetails();

  const handleSettingsChange = (updatedSettings: Settings) => {
    if (detailsContext) {
      const newDetails = { ...detailsContext, settings: updatedSettings };
      setDetailsContext(newDetails);
    }
  };

  return (
    <>
      <SettingStepProvider settings={settings}>
        {/* Image on the left, settings on the right at every window width.
            Both columns shrink together; below the page's minimum width the
            page scrolls sideways instead of stacking them. */}
        <div className="flex flex-row gap-4 flex-grow min-w-[860px]">
          <div className="flex-[2] min-w-0">
            <OutlineImageSelector
              dictionary={dictionary}
              settings={settings}
            ></OutlineImageSelector>
            {children}
            <div className="flex flex-row gap-2 mt-3">
              <ExportFileButtons dictionary={dictionary}></ExportFileButtons>
            </div>
          </div>
          <div className="h-[calc(100vh-12rem)] min-h-[480px] overflow-y-auto overflow-x-hidden flex-[1] min-w-[320px]">
            <SimpleSettingsEditor
              dictionary={dictionary}
              settings={settings}
              onChange={handleSettingsChange}
              openDetailedSettings={openDetailedSettings}
            ></SimpleSettingsEditor>
          </div>
        </div>
      </SettingStepProvider>
    </>
  );
};

export default SimpleCalibration;
