"use client";

import { Dictionary } from "@/app/dictionaries";
import { useCallback, useEffect, useState } from "react";
import SimpleCalibration from "./simple/SimpleCalibration";
import { AdvancedCalibration } from "./advanced/AdvancedCalibration";
import { useOpenCvWorker } from "./worker/OpenCvWorker";
import { useLoading } from "@/context/LoadingContext";
import { Context, useDetails } from "@/context/DetailsContext";
import { applyDefaults, defaultSettings } from "@/lib/opencv/Settings";
import { useIndexedDB } from "react-indexed-db-hook";
import { useRouter } from "next/navigation";
import ErrorMessage from "../error/ErrorMessage";
import BottomButtons from "./BottomButtons";
import useNavigationHistory from "@/context/NavigationHistory";
import StepName from "@/lib/opencv/processor/steps/StepName";
import { useResultContext } from "./ResultContext";
import { imageDataToBlob } from "@/lib/utils/ImageData";
import { ContourOutline } from "@/lib/data/contour/ContourPoints";
import ContextDetailsName from "./ContextDetailsName";
import { findStep } from "@/lib/opencv/StepResult";
import { decodePngToImageData as decodePngToImageData } from "@/lib/utils/ImagePng";

type Props = {
  dictionary: Dictionary;
};

const CalibrationComponent = ({ dictionary }: Props) => {
  const { update } = useIndexedDB("details");
  const { add: addImageBlob, deleteRecord: deleteImageBlob } =
    useIndexedDB("files");
  const router = useRouter();
  const { getHistory, clearHistory } = useNavigationHistory();

  const { detailsContext } = useDetails();

  const { setLoading } = useLoading();

  const [simpleMode, setSimpleMode] = useState(true);

  const [errorMessage, setErrorMessage] = useState<string>();

  const { stepResults } = useResultContext();

  const { rerunOpenCv, settingsChanged, updateAllWorkData } =
    useOpenCvWorker(setErrorMessage);

  useEffect(() => {
    // TODO better initialization
    if (detailsContext && stepResults.length == 0) {
      updateAllWorkData();
    }
  }, [detailsContext, stepResults]);

  useEffect(() => {
    setLoading(false);
  }, []);

  const saveContext = useCallback(
    (contours?: ContourOutline[], paperImageId?: number) => {
      if (paperImageId && detailsContext.paperImage) {
        deleteImageBlob(detailsContext.paperImage).then(() => {});
      }
      // A tool axis set by hand while tracing becomes the pocket depths axis.
      const tracedAxis = (detailsContext.settings as any)?.[StepName.TRACE_INK]?.axisAngle as number | undefined;
      const zones =
        tracedAxis != undefined && detailsContext.zones && Math.abs(detailsContext.zones.angle - tracedAxis) > 0.05
          ? { ...detailsContext.zones, angle: tracedAxis }
          : detailsContext.zones;
      const context: Context = {
        ...detailsContext,
        zones,
        contours: contours ? contours : [],
        paperImage: paperImageId ? paperImageId : detailsContext.paperImage,
      };
      update(context).then(() => {
        setLoading(false);
        // Pocket depths are the last step; it returns to where we came from.
        if (context.id != undefined) {
          router.push("/tool-depths?id=" + context.id);
          return;
        }
        const lastRoute = getHistory().pop();
        if (!lastRoute || lastRoute == "/from-image") {
          router.push("/");
        } else {
          router.push(lastRoute);
        }
        clearHistory();
      });
    },
    [
      clearHistory,
      deleteImageBlob,
      detailsContext,
      getHistory,
      router,
      setLoading,
      update,
    ]
  );

  const saveAndClose = useCallback(async () => {
    setLoading(true);
    const contours = stepResults.pop()!.contours;
    const paperImage = stepResults.find(
      (it) => it.stepName == StepName.EXTRACT_PAPER
    )?.pngBuffer;
    if (paperImage) {
      const imageData = await decodePngToImageData(paperImage);
      const paperImageBlob = await imageDataToBlob(imageData);
      const paperImageId = await addImageBlob({ blob: paperImageBlob });
      saveContext(contours, paperImageId);
    } else {
      saveContext(contours);
    }
  }, [addImageBlob, saveContext, setLoading, stepResults]);

  useEffect(() => {
    // Fix for settings and their config changes between versions
    if (detailsContext?.settings) {
      detailsContext.settings = applyDefaults(
        defaultSettings(),
        detailsContext.settings
      );
    }
  });

  const openDetailedSettings = useCallback(() => {
    setSimpleMode(false);
  }, []);

  const onClose = useCallback(() => {
    simpleMode ? saveAndClose() : setSimpleMode(true);
  }, [saveAndClose, simpleMode]);

  const largeScreenErrorMessage = (
    <div className="ml-4 mt-2">
      {errorMessage && (
        <ErrorMessage className="" text={errorMessage}></ErrorMessage>
      )}
    </div>
  );

  return (
    <>
      <ContextDetailsName></ContextDetailsName>
      <div className="flex flex-col h-[calc(100vh-9.9rem)] min-h-[520px]">
        <div className="flex-grow overflow-auto mb-auto">
          {simpleMode && detailsContext && (
            <>
              <SimpleCalibration
                dictionary={dictionary}
                settings={applyDefaults(
                  defaultSettings(),
                  detailsContext.settings
                )}
                openDetailedSettings={openDetailedSettings}
              >
                {largeScreenErrorMessage}
              </SimpleCalibration>
            </>
          )}
          {!simpleMode && detailsContext && (
            <>
              <AdvancedCalibration dictionary={dictionary}>
                {largeScreenErrorMessage}
              </AdvancedCalibration>
            </>
          )}
        </div>
        <div className="w-full mt-4">
          <BottomButtons
            dictionary={dictionary}
            rerun={rerunOpenCv}
            onClose={onClose}
            settingsChanged={settingsChanged}
            simpleMode={simpleMode}
          ></BottomButtons>
        </div>
      </div>
    </>
  );
};

export default CalibrationComponent;
