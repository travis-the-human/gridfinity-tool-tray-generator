"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import InputField from "../fields/InputField";
import Button from "../Button";
import SelectField from "../fields/SelectField";
import Orientation, { orientationOptionsFor } from "@/lib/Orientation";
import PaperSize, {
  PaperDimensions,
  paperSizeOfDimensions,
  paperSizeOptionsFor,
} from "@/lib/PaperSize";
import { Context, useDetails } from "@/context/DetailsContext";
import { useRouter } from "next/navigation";
import { useLoading } from "@/context/LoadingContext";
import { useIndexedDB } from "react-indexed-db-hook";
import { defaultSettings } from "@/lib/opencv/Settings";
import ImageField from "../fields/ImageField";
import NumberField from "../fields/NumberField";
import StepName from "@/lib/opencv/processor/steps/StepName";
import useNavigationHistory from "@/context/NavigationHistory";
import { useErrorModal } from "../error/ErrorContext";
import { idQuery } from "@/lib/utils/UrlParams";
import { useSavedFile } from "@/lib/SavedFile";
import CheckboxField from "../fields/CheckboxField";
import PaperSettings from "@/lib/opencv/PaperSettings";
import Point from "@/lib/data/Point";
import ReferencePointPicker from "./ReferencePointPicker";
import Link from "next/link";
import useGridDetection from "@/lib/opencv/grid/useGridDetection";

type GridDetectionState =
  | { status: "idle" }
  | { status: "running" }
  | {
      status: "found";
      across: number;
      down: number;
      crossings: number;
      relativeError: number;
      dots: Point[];
    }
  | { status: "failed"; reason: string; dots: Point[] };

const fillTemplate = (template: string, values: { [key: string]: string | number }) =>
  Object.entries(values).reduce(
    (text, [key, value]) => text.replaceAll(`{${key}}`, `${value}`),
    template
  );

export enum ReferenceMode {
  PAPER = "paper",
  POINTS = "points",
}

type Props = {
  dictionary: any;
};

type Form = {
  name: string;
  orientation: string;
  width: number;
  height: number;
  skipPaperDetection: boolean;
  referenceMode: ReferenceMode;
  manualCorners: Point[];
  gridPitch: number;
  squaresX: number;
  squaresY: number;
};

const paperSettingsOf = (context: Context) => {
  const settings = context?.settings;
  if (settings && settings[StepName.EXTRACT_PAPER]) {
    return settings[StepName.EXTRACT_PAPER]?.paperSettings;
  } else {
    return defaultSettings()[StepName.EXTRACT_PAPER].paperSettings;
  }
};

const paperSizeOfContext = (detailsContext: Context) => {
  const settings = detailsContext?.settings;
  const paperSettings = settings
    ? settings[StepName.EXTRACT_PAPER]?.paperSettings
    : null;
  if (paperSettings) {
    return paperSizeOfDimensions(paperSettings.width, paperSettings.height);
  } else {
    return "A4";
  }
};

const initialFormDataOf = (context: Context): Form => {
  const paperSettings = paperSettingsOf(context) as PaperSettings;
  const previousSettings = context?.settings
    ? context?.settings[StepName.INPUT]
    : {};
  const skipPaperDetection = previousSettings
    ? previousSettings.skipPaperDetection === true
    : false;
  const manualCorners: Point[] =
    context?.settings?.[StepName.FIND_PAPER_OUTLINE]?.manualCorners ?? [];
  return {
    name: "",
    orientation: paperSettings.orientation,
    width: paperSettings.width,
    height: paperSettings.height,
    skipPaperDetection: skipPaperDetection,
    referenceMode:
      manualCorners.length == 4 ? ReferenceMode.POINTS : ReferenceMode.PAPER,
    manualCorners: manualCorners,
    gridPitch: 10,
    squaresX: Math.round(paperSettings.width / 10),
    squaresY: Math.round(paperSettings.height / 10),
  };
};

const DetailsForm = ({ dictionary }: Props) => {
  const router = useRouter();
  const { addHistory } = useNavigationHistory();
  const { detailsContext, setDetailsContext } = useDetails();
  const { showError } = useErrorModal();
  const { setLoading } = useLoading();
  const { add } = useIndexedDB("details");

  const imageBlob = useSavedFile(detailsContext.imageFile);
  const [paperSize, setPaperSize] = useState(
    paperSizeOfContext(detailsContext)
  );

  const [formData, setFormData] = useState<Form>(
    initialFormDataOf(detailsContext)
  );

  const detect = useGridDetection();
  const [gridDetection, setGridDetection] = useState<GridDetectionState>({
    status: "idle",
  });

  const runGridDetection = useCallback(() => {
    if (!imageBlob) return;
    setGridDetection({ status: "running" });
    detect(imageBlob).then(
      (result) => {
        if (!result.found) {
          setGridDetection({ status: "failed", reason: result.reason, dots: [] });
          return;
        }
        setFormData((current) => ({
          ...current,
          manualCorners: result.corners,
          squaresX: result.squaresAcross,
          squaresY: result.squaresDown,
          width: Math.round(result.squaresAcross * current.gridPitch * 1000) / 1000,
          height: Math.round(result.squaresDown * current.gridPitch * 1000) / 1000,
        }));
        setGridDetection({
          status: "found",
          across: result.squaresAcross,
          down: result.squaresDown,
          crossings: result.inliers.length,
          relativeError: result.relativeError ?? 0,
          dots: result.inliers,
        });
      },
      (error) => {
        console.error("Grid detection failed", error);
        setGridDetection({ status: "failed", reason: `${error}`, dots: [] });
      }
    );
  }, [detect, imageBlob]);

  const isPointsMode = formData.referenceMode == ReferenceMode.POINTS;
  const hasCorners = formData.manualCorners.length > 0;
  useEffect(() => {
    if (isPointsMode && imageBlob && !hasCorners && gridDetection.status == "idle") {
      runGridDetection();
    }
  }, [isPointsMode, imageBlob, hasCorners, gridDetection.status, runGridDetection]);

  // Remove loading from previous screen, but not on form save
  useEffect(() => {
    setLoading(false);
  }, []);

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const handlePaperChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const size = event.target.value;
    setPaperSize(size);
    if (size != "custom") {
      const dimensions = PaperDimensions[size as PaperSize];
      setFormData({
        ...formData,
        width: dimensions.width,
        height: dimensions.height,
      });
    }
  };

  const handlePaperSizeChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setPaperSize("custom");
    handleChange(event);
  };

  const handleSkipPaperDetectionChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormData({
      ...formData,
      skipPaperDetection: event.target.checked,
    });
  };

  const usesPoints = isPointsMode;

  const handleReferenceModeChange = (
    event: React.ChangeEvent<HTMLSelectElement>
  ) => {
    const mode = event.target.value as ReferenceMode;
    if (mode == ReferenceMode.POINTS) {
      setPaperSize("custom");
      setFormData({
        ...formData,
        referenceMode: mode,
        skipPaperDetection: false,
        orientation: Orientation.PORTRAIT,
        width: formData.squaresX * formData.gridPitch,
        height: formData.squaresY * formData.gridPitch,
      });
    } else {
      setFormData({ ...formData, referenceMode: mode });
    }
  };

  const handleGridChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const name = event.target.name;
    const value = Number.parseFloat(event.target.value);
    setFormData((current) => {
      const updated = { ...current, [name]: value };
      if (
        [updated.gridPitch, updated.squaresX, updated.squaresY].every(
          (it) => it > 0
        )
      ) {
        updated.width =
          Math.round(updated.squaresX * updated.gridPitch * 1000) / 1000;
        updated.height =
          Math.round(updated.squaresY * updated.gridPitch * 1000) / 1000;
      }
      return updated;
    });
  };

  const onFormSave = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (usesPoints && formData.manualCorners.length != 4) {
      showError(new Error("Pick all 4 reference corners on the photo first."));
      return;
    }
    setLoading(true);

    const settings = detailsContext?.settings || defaultSettings();
    settings.extractPaper.paperSettings = {
      width: Number(formData.width),
      height: Number(formData.height),
      orientation: (usesPoints
        ? Orientation.PORTRAIT
        : formData.orientation) as Orientation,
    };
    settings.input.skipPaperDetection = usesPoints
      ? false
      : formData.skipPaperDetection;
    settings[StepName.FIND_PAPER_OUTLINE] = {
      ...defaultSettings()[StepName.FIND_PAPER_OUTLINE],
      ...settings[StepName.FIND_PAPER_OUTLINE],
      manualCorners: usesPoints ? formData.manualCorners : [],
    };
    if (usesPoints) {
      settings.extractPaper.paperIndex = 0;
      settings.extractPaper.shrinkPaper = 0;
    }
    const newContext: Context = {
      details: {
        name: formData.name,
        width: Number(formData.width),
        height: Number(formData.height),
        orientation: settings.extractPaper.paperSettings.orientation,
      },
      settings: settings,
      addDate: new Date(),
      imageFile: detailsContext.imageFile,
      contours: [],
      paperImage: undefined,
      thumbnail: detailsContext.thumbnail,
    };
    delete newContext.id;
    add(newContext).then(
      (dbId) => {
        setDetailsContext({ ...newContext, id: dbId });
        addHistory("/details");
        router.push("/calibration" + "?" + idQuery(dbId.toString()));
      },
      (error) => {
        showError(error);
        setLoading(false);
      }
    );
  };

  const paperSizeNumberRange = {
    min: 0.001,
    max: 1000000,
    step: 0.001,
  };

  return (
    <form
      className="m-4 flex flex-col gap-3 max-w-[60vh] mx-auto"
      onSubmit={onFormSave}
    >
      {usesPoints ? (
        <ReferencePointPicker
          blob={imageBlob}
          dots={"dots" in gridDetection ? gridDetection.dots : undefined}
          points={formData.manualCorners}
          onChange={(points) =>
            setFormData((current) => ({ ...current, manualCorners: points }))
          }
        ></ReferencePointPicker>
      ) : (
        <ImageField dictionary={dictionary} blob={imageBlob}></ImageField>
      )}

      <InputField
        value={formData.name}
        onChange={handleChange}
        label={dictionary.details.name}
        name={"name"}
        type={"string"}
        autofocus
        required
      ></InputField>

      <SelectField
        className="w-full"
        label={dictionary.details.referenceMode}
        name={"referenceMode"}
        options={[
          { value: ReferenceMode.PAPER, label: dictionary.details.referencePaper },
          { value: ReferenceMode.POINTS, label: dictionary.details.referencePoints },
        ]}
        value={formData.referenceMode}
        onChange={handleReferenceModeChange}
      ></SelectField>

      {usesPoints && (
        <>
          <div className="flex flex-row items-start gap-2">
            <p className="text-sm grow">{dictionary.details.referencePointsHelp}</p>
            <button
              id="detect-grid"
              type="button"
              className="px-3 py-0.5 text-sm rounded-md border border-black dark:border-white whitespace-nowrap"
              onClick={runGridDetection}
              disabled={gridDetection.status == "running" || !imageBlob}
            >
              {dictionary.details.detectGrid}
            </button>
          </div>
          {gridDetection.status != "idle" && (
            <p
              id="grid-detection-status"
              className={
                "text-sm p-2 rounded-lg border-2 " +
                (gridDetection.status == "failed" ? "border-red" : "border-blue")
              }
            >
              {gridDetection.status == "running" && dictionary.details.detectingGrid}
              {gridDetection.status == "found" &&
                fillTemplate(dictionary.details.gridFound, {
                  across: gridDetection.across,
                  down: gridDetection.down,
                  crossings: gridDetection.crossings,
                  error: (gridDetection.relativeError * formData.gridPitch).toFixed(2),
                })}
              {gridDetection.status == "failed" &&
                fillTemplate(dictionary.details.gridNotFound, {
                  reason: gridDetection.reason,
                })}
            </p>
          )}
          <div className="flex flex-col xl:flex-row w-full gap-2">
            <NumberField
              className="w-full"
              value={formData.gridPitch}
              onChange={handleGridChange}
              label={dictionary.details.gridPitch}
              name={"gridPitch"}
              numberRange={{ min: 0.001, max: 1000, step: 0.001 }}
            ></NumberField>
            <NumberField
              className="w-full"
              value={formData.squaresX}
              onChange={handleGridChange}
              label={dictionary.details.squaresX}
              name={"squaresX"}
              numberRange={{ min: 1, max: 10000, step: 1 }}
            ></NumberField>
            <NumberField
              className="w-full"
              value={formData.squaresY}
              onChange={handleGridChange}
              label={dictionary.details.squaresY}
              name={"squaresY"}
              numberRange={{ min: 1, max: 10000, step: 1 }}
            ></NumberField>
          </div>
          <div className="flex flex-col xl:flex-row w-full gap-2">
            <NumberField
              className="w-full"
              value={formData.width}
              onChange={handleChange}
              label={dictionary.details.referenceWidth}
              name={"width"}
              numberRange={paperSizeNumberRange}
            ></NumberField>
            <NumberField
              className="w-full"
              value={formData.height}
              onChange={handleChange}
              label={dictionary.details.referenceHeight}
              name={"height"}
              numberRange={paperSizeNumberRange}
            ></NumberField>
          </div>
        </>
      )}

      {!usesPoints && (
      <div className="flex flex-col xl:flex-row w-full gap-2">
        <SelectField
          className="w-full"
          label={dictionary.details.orientation}
          name={"orientation"}
          options={orientationOptionsFor(dictionary)}
          value={formData.orientation}
          onChange={handleChange}
        ></SelectField>
        <SelectField
          className="w-full"
          label={dictionary.details.paperSize}
          name={"paperSize"}
          options={paperSizeOptionsFor(dictionary)}
          value={paperSize}
          onChange={handlePaperChange}
        ></SelectField>
      </div>

      )}

      {!usesPoints && paperSize == "custom" && (
        <div className="flex flex-col xl:flex-row w-full gap-2">
          <NumberField
            className="w-full"
            value={formData.width}
            onChange={handlePaperSizeChange}
            label={dictionary.details.width}
            name={"width"}
            numberRange={paperSizeNumberRange}
          ></NumberField>
          <NumberField
            className="w-full"
            value={formData.height}
            onChange={handlePaperSizeChange}
            label={dictionary.details.height}
            name={"height"}
            numberRange={paperSizeNumberRange}
          ></NumberField>
        </div>
      )}
      {!usesPoints && (
        <CheckboxField
          value={formData.skipPaperDetection}
          onChange={handleSkipPaperDetectionChange}
          label={dictionary.details.skipPaperDetection}
          name="skipPaperDetection"
        ></CheckboxField>
      )}
      <Link className="underline text-sm" href="/calibration-sheet" target="_blank">
        {dictionary.details.printCalibrationSheet}
      </Link>
      <Button className="mt-4">
        <label>{dictionary.details.findOutline}</label>
      </Button>
    </form>
  );
};

export default DetailsForm;
