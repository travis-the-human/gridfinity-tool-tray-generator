"use client";
import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
  useEffect,
} from "react";
import StepResult, {
  findStep,
  inputStepOf,
  placeholderSteps,
} from "@/lib/opencv/StepResult";
import { useDetails } from "@/context/DetailsContext";
import StepName from "@/lib/opencv/processor/steps/StepName";

type ResultContextType = {
  stepResults: StepResult[];
  setStepResults: React.Dispatch<React.SetStateAction<StepResult[]>>;
  outdatedSteps: StepName[];
  setOutdatedSteps: React.Dispatch<React.SetStateAction<StepName[]>>;
  objectOutlineImages: ArrayBuffer[];
  updateObjectOutlines: (objectOutlines: ArrayBuffer[]) => void;
  paperOutlineImages: ArrayBuffer[];
  updatePaperOutlines: (paperOutlines: ArrayBuffer[]) => void;
  // Outline hovered in "Choose outlines", shown alone on the image.
  highlightedOutline?: number;
  setHighlightedOutline: (index?: number) => void;
  // While set, a click on the calibration image is passed here (normalized
  // 0-1 coordinates) instead of panning: the marker-colour eyedropper.
  imagePicker?: (point: { x: number; y: number }) => void;
  setImagePicker: (
    picker?: (point: { x: number; y: number }) => void,
    plainPhoto?: boolean
  ) => void;
  // The eyedropper wants the plain photo shown while picking; drawing on the
  // outline keeps the current image.
  imagePickerPlain: boolean;
};

const ResultContext = createContext<ResultContextType | undefined>(undefined);

export const ResultProvider = ({ children }: { children: ReactNode }) => {
  const { detailsContext, contextImagePng: contextImageData } = useDetails();
  const [stepResults, setStepResults] = useState<StepResult[]>(
    placeholderSteps(detailsContext)
  );
  const [outdatedSteps, setOutdatedSteps] = useState<StepName[]>([]);
  const [highlightedOutline, setHighlightedOutline] = useState<number>();
  const [imagePicker, setImagePickerState] = useState<
    ((point: { x: number; y: number }) => void) | undefined
  >();
  // Functions in state must be wrapped, or React calls them as updaters.
  const [imagePickerPlain, setImagePickerPlain] = useState(false);
  const setImagePicker = (
    picker?: (point: { x: number; y: number }) => void,
    plainPhoto = false
  ) => {
    setImagePickerState(() => picker);
    setImagePickerPlain(!!picker && plainPhoto);
  };
  const [paperOutlineImages, setPaperOutlineImages] = useState<ArrayBuffer[]>([]);
  const [objectOutlineImages, setObjectOutlineImages] = useState<ArrayBuffer[]>(
    []
  );

  useEffect(() => {
    const input = findStep(StepName.INPUT).in(stepResults);
    if (
      contextImageData &&
      (!input.pngBuffer || input.pngBuffer.byteLength == 0)
    ) {
      setStepResults((previous) => {
        return previous.map((it) => {
          if (it.stepName == StepName.INPUT) {
            return inputStepOf(contextImageData);
          } else {
            return it;
          }
        });
      });
    }
  }, [contextImageData, stepResults]);

  return (
    <ResultContext.Provider
      value={{
        stepResults: stepResults,
        setStepResults: setStepResults,

        outdatedSteps: outdatedSteps,
        setOutdatedSteps: setOutdatedSteps,

        objectOutlineImages: objectOutlineImages,
        updateObjectOutlines: setObjectOutlineImages,

        paperOutlineImages: paperOutlineImages,
        updatePaperOutlines: setPaperOutlineImages,

        highlightedOutline,
        setHighlightedOutline,
        imagePicker,
        setImagePicker,
        imagePickerPlain,
      }}
    >
      {children}
    </ResultContext.Provider>
  );
};

export const useResultContext = (): ResultContextType => {
  const context = useContext(ResultContext);
  if (context === undefined) {
    throw new Error("useResultContext must be used within an ResultProvider");
  }
  return context;
};
