"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useLengthUnit } from "@/lib/units/LengthUnit";
import UnitToggle from "../fields/UnitToggle";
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
import { orientedReferenceSize } from "@/lib/opencv/processor/CornerOrder";
import useNavigationHistory from "@/context/NavigationHistory";
import { useErrorModal } from "../error/ErrorContext";
import { idQuery } from "@/lib/utils/UrlParams";
import { useSavedFile } from "@/lib/SavedFile";
import CheckboxField from "../fields/CheckboxField";
import PaperSettings from "@/lib/opencv/PaperSettings";
import Point from "@/lib/data/Point";
import Link from "next/link";
import useGridDetection from "@/lib/opencv/grid/useGridDetection";
import { dpiOfBlob } from "@/lib/image/ImageDpi";
import { ReuseStep } from "@/lib/opencv/processor/steps/ExtractPaper";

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
  // A flatbed scan: the whole image is the reference, scaled by its DPI.
  SCAN = "scan",
}

// Corners of the whole image, used as the reference for scans.
const FULL_FRAME: Point[] = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
];

const isFullFrame = (corners: Point[]) =>
  corners.length == 4 &&
  corners.every((it, i) => it.x == FULL_FRAME[i].x && it.y == FULL_FRAME[i].y);

const DEFAULT_DPI = 300;

type DpiSource = "file" | "manual";

// What the 4 clicked points are.
enum PointsKind {
  // The corners of a sheet of paper of known size.
  PAPER = "paper",
  // Crossings of a printed grid of known pitch.
  GRID = "grid",
}

// The reference choices offered in one list.
const POINTS_PAPER = "points-paper";
const POINTS_GRID = "points-grid";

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
  tracedLine: boolean;
  dpi: number;
  pointsKind: PointsKind;
  // Sheet size for paper corners: a PaperSize key or "custom".
  sheet: string;
  // Tool height in mm (0 = not given).
  thickness: number;
  // Ideal pocket depth in mm (0 = not given: the pocket starts at the tool height).
  pocketDepth: number;
};

const sheetOf = (width: number, height: number) => {
  const size = paperSizeOfDimensions(width, height);
  return size != "custom" ? size : paperSizeOfDimensions(height, width);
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
  const savedCorners: Point[] =
    context?.settings?.[StepName.FIND_PAPER_OUTLINE]?.manualCorners ?? [];
  // First run: default to a scanned, hand-traced outline.
  const firstRun = !context?.settings;
  const isScan = firstRun || isFullFrame(savedCorners);
  // Corners belong to one photo: a new upload starts without them.
  const manualCorners = isScan || !context?.id ? [] : savedCorners;
  const wasPoints = !isScan && savedCorners.length == 4;
  return {
    name: !context?.id && context?.details?.sample ? context.details.name : "",
    orientation: paperSettings.orientation,
    width: paperSettings.width,
    height: paperSettings.height,
    skipPaperDetection: skipPaperDetection,
    referenceMode: isScan
      ? ReferenceMode.SCAN
      : wasPoints
      ? ReferenceMode.POINTS
      : ReferenceMode.PAPER,
    manualCorners: manualCorners,
    gridPitch: 10,
    squaresX: Math.round(paperSettings.width / 10),
    squaresY: Math.round(paperSettings.height / 10),
    tracedLine: firstRun || previousSettings?.tracedLine === true,
    dpi: previousSettings?.scanDpi ?? DEFAULT_DPI,
    pointsKind:
      previousSettings?.pointsKind == PointsKind.GRID ? PointsKind.GRID : PointsKind.PAPER,
    sheet: sheetOf(paperSettings.width, paperSettings.height),
    thickness: context?.details?.thickness ?? 0,
    pocketDepth: context?.details?.pocketDepth ?? 0,
  };
};

const DetailsForm = ({ dictionary }: Props) => {
  const router = useRouter();
  const { addHistory } = useNavigationHistory();
  const { detailsContext, setDetailsContext, detailsLoaded } = useDetails();
  useEffect(() => {
    if (detailsLoaded && !detailsContext) router.replace("/");
  }, [detailsLoaded, detailsContext, router]);
  const { showError } = useErrorModal();
  const { setLoading } = useLoading();
  const { add } = useIndexedDB("details");

  const imageBlob = useSavedFile(detailsContext?.imageFile);
  const length = useLengthUnit();
  const [paperSize, setPaperSize] = useState(
    paperSizeOfContext(detailsContext)
  );

  const [formData, setFormData] = useState<Form>(
    initialFormDataOf(detailsContext)
  );

  const [imageSize, setImageSize] = useState<{ width: number; height: number }>();
  const [dpiSource, setDpiSource] = useState<DpiSource>();

  // Pixel size and stored resolution of the image, needed to measure scans.
  useEffect(() => {
    if (!imageBlob) return;
    let cancelled = false;
    createImageBitmap(imageBlob).then(
      (bitmap) => {
        if (!cancelled) setImageSize({ width: bitmap.width, height: bitmap.height });
        bitmap.close();
      },
      (error) => console.warn("Could not read image size", error)
    );
    dpiOfBlob(imageBlob).then((dpi) => {
      if (cancelled || !dpi) return;
      setDpiSource("file");
      setFormData((current) => ({ ...current, dpi }));
    });
    return () => {
      cancelled = true;
    };
  }, [imageBlob]);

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
  const isGridPoints = isPointsMode && formData.pointsKind == PointsKind.GRID;
  const isPaperPoints = isPointsMode && formData.pointsKind == PointsKind.PAPER;
  const hasCorners = formData.manualCorners.length > 0;
  useEffect(() => {
    if (isGridPoints && imageBlob && !hasCorners && gridDetection.status == "idle") {
      runGridDetection();
    }
  }, [isGridPoints, imageBlob, hasCorners, gridDetection.status, runGridDetection]);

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
  const isScanMode = formData.referenceMode == ReferenceMode.SCAN;
  const scanSize =
    imageSize && formData.dpi > 0
      ? {
          width: Math.round((imageSize.width / formData.dpi) * 25.4 * 100) / 100,
          height: Math.round((imageSize.height / formData.dpi) * 25.4 * 100) / 100,
        }
      : undefined;

  const handleReferenceModeChange = (
    event: React.ChangeEvent<HTMLSelectElement>
  ) => {
    const value = event.target.value;
    const mode = (
      value == POINTS_PAPER || value == POINTS_GRID ? ReferenceMode.POINTS : value
    ) as ReferenceMode;
    if (value == POINTS_GRID) {
      setPaperSize("custom");
      setFormData({
        ...formData,
        referenceMode: mode,
        pointsKind: PointsKind.GRID,
        skipPaperDetection: false,
        orientation: Orientation.PORTRAIT,
        width: formData.squaresX * formData.gridPitch,
        height: formData.squaresY * formData.gridPitch,
      });
    } else if (value == POINTS_PAPER) {
      const sheet = formData.sheet == "custom" ? PaperSize.US_LETTER : formData.sheet;
      const dimensions = PaperDimensions[sheet as PaperSize];
      setFormData({
        ...formData,
        referenceMode: mode,
        pointsKind: PointsKind.PAPER,
        sheet,
        skipPaperDetection: false,
        orientation: Orientation.PORTRAIT,
        width: dimensions?.width ?? formData.width,
        height: dimensions?.height ?? formData.height,
      });
    } else if (mode == ReferenceMode.SCAN) {
      setFormData({
        ...formData,
        referenceMode: mode,
        skipPaperDetection: false,
        orientation: Orientation.PORTRAIT,
      });
    } else {
      setFormData({ ...formData, referenceMode: mode });
    }
  };

  const handleSheetChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const sheet = event.target.value;
    const dimensions = PaperDimensions[sheet as PaperSize];
    setFormData((current) => ({
      ...current,
      sheet,
      ...(dimensions ? { width: dimensions.width, height: dimensions.height } : {}),
    }));
  };

  // The reference size turned to match the picked corners (a sheet lying
  // landscape in the photo is measured landscape).
  const oriented =
    isPointsMode && imageSize && formData.manualCorners.length == 4
      ? orientedReferenceSize(formData.manualCorners, imageSize, Number(formData.width), Number(formData.height))
      : undefined;

  const handleDpiChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const dpi = Number.parseFloat(event.target.value);
    setDpiSource("manual");
    setFormData((current) => ({ ...current, dpi }));
  };

  const handleTracedLineChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const tracedLine = event.target.value == "traced";
    setFormData((current) => ({ ...current, tracedLine }));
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
    if (isScanMode && !scanSize) {
      showError(new Error("Enter the scan resolution (DPI) first."));
      return;
    }
    setLoading(true);

    const usesCorners = usesPoints || isScanMode;
    const settings = detailsContext?.settings || defaultSettings();
    const width = isScanMode
      ? scanSize!.width
      : oriented
      ? oriented.width
      : Number(formData.width);
    const height = isScanMode
      ? scanSize!.height
      : oriented
      ? oriented.height
      : Number(formData.height);
    settings.extractPaper.paperSettings = {
      width,
      height,
      orientation: (usesCorners
        ? Orientation.PORTRAIT
        : formData.orientation) as Orientation,
    };
    settings.input = {
      ...defaultSettings()[StepName.INPUT],
      ...settings.input,
      skipPaperDetection: usesCorners ? false : formData.skipPaperDetection,
      tracedLine: formData.tracedLine,
      scanDpi: formData.dpi,
      pointsKind: formData.pointsKind,
      // Tells the Calibration page to ask for the 4 corners.
      pickCorners: usesPoints && formData.manualCorners.length != 4,
    };
    if (formData.tracedLine) {
      // The traced line is found by colour, so keep the page in colour.
      settings.extractPaper.reuseStep = ReuseStep.NONE;
    }
    settings[StepName.FIND_PAPER_OUTLINE] = {
      ...defaultSettings()[StepName.FIND_PAPER_OUTLINE],
      ...settings[StepName.FIND_PAPER_OUTLINE],
      // Corners found by grid detection (or kept from an earlier visit) are
      // used; otherwise they are picked on the Calibration page.
      manualCorners: isScanMode
        ? FULL_FRAME
        : usesPoints && formData.manualCorners.length == 4
        ? formData.manualCorners
        : [],
      // A scan's frame is exact; there is no corner to snap to.
      refineManualCorners: !isScanMode,
    };
    if (!detailsContext?.id) {
      // Drawn strokes and hole choices belong to one photo: a new upload
      // starts without them.
      if (settings[StepName.TRACE_INK]) {
        settings[StepName.TRACE_INK] = { ...settings[StepName.TRACE_INK], strokes: [] };
      }
      if (settings[StepName.FILTER_OBJECTS]) {
        settings[StepName.FILTER_OBJECTS] = { ...settings[StepName.FILTER_OBJECTS], removedHoles: [] };
      }
    }
    if (usesCorners) {
      settings.extractPaper.paperIndex = 0;
      settings.extractPaper.shrinkPaper = 0;
    }
    const newContext: Context = {
      details: {
        name: formData.name,
        width,
        height,
        orientation: settings.extractPaper.paperSettings.orientation,
        thickness: formData.thickness > 0 ? formData.thickness : undefined,
        pocketDepth: formData.pocketDepth > 0 ? formData.pocketDepth : undefined,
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
        addHistory("/from-image");
        router.push("/tool-details" + "?" + idQuery(dbId.toString()));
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

  // Opened directly (bookmark, shared link, reload) with no photo and no
  // saved contour: there is nothing to describe, so start at the home page.
  if (!detailsContext) {
    return <p className="m-8 text-center opacity-70">Loading…</p>;
  }

  return (
    <form
      className="m-4 flex flex-col gap-3 max-w-[min(95vw,80vh)] mx-auto"
      onSubmit={onFormSave}
    >
      {/* Corners are picked on the Calibration page, not here. */}
      <ImageField dictionary={dictionary} blob={imageBlob}></ImageField>

      <InputField
        value={formData.name}
        onChange={handleChange}
        label={dictionary.details.name}
        name={"name"}
        type={"string"}
        autofocus
        required
      ></InputField>
      <div className="flex flex-row items-end gap-2">
        <NumberField
          className="grow"
          value={length.toUnit(formData.thickness)}
          onChange={(event) => {
            const value = length.fromUnit(Number.parseFloat(event.target.value));
            setFormData((current) => ({ ...current, thickness: Number.isFinite(value) ? value : 0 }));
          }}
          label={dictionary.details.thickness.replace("mm", length.unit)}
          name={"thickness"}
          numberRange={{ min: 0, max: 500, step: length.step(0.1) }}
        ></NumberField>
        <UnitToggle className="mb-1"></UnitToggle>
      </div>
      <NumberField
        value={formData.pocketDepth > 0 ? length.toUnit(formData.pocketDepth) : ""}
        onChange={(event) => {
          const value = length.fromUnit(Number.parseFloat(event.target.value));
          setFormData((current) => ({ ...current, pocketDepth: Number.isFinite(value) && value > 0 ? value : 0 }));
        }}
        label={dictionary.details.pocketDepth.replace("mm", length.unit)}
        name={"pocketDepth"}
        numberRange={{ min: 0, max: 500, step: length.step(0.1) }}
      ></NumberField>

      <SelectField
        className="w-full"
        label={dictionary.details.outlineSource}
        name={"outlineSource"}
        options={[
          { value: "traced", label: dictionary.details.sourceTraced },
          { value: "object", label: dictionary.details.sourceObject },
        ]}
        value={formData.tracedLine ? "traced" : "object"}
        onChange={handleTracedLineChange}
      ></SelectField>
      {formData.tracedLine && (
        <p className="text-sm" id="traced-line-help">
          {dictionary.details.tracedHelp}
        </p>
      )}

      <SelectField
        className="w-full"
        label={dictionary.details.referenceMode}
        name={"referenceMode"}
        options={[
          { value: ReferenceMode.SCAN, label: dictionary.details.referenceScan },
          { value: POINTS_PAPER, label: dictionary.details.referencePaperCorners },
          { value: POINTS_GRID, label: dictionary.details.referenceGridPoints },
          { value: ReferenceMode.PAPER, label: dictionary.details.referencePaper },
        ]}
        value={
          isPointsMode
            ? formData.pointsKind == PointsKind.GRID
              ? POINTS_GRID
              : POINTS_PAPER
            : formData.referenceMode
        }
        onChange={handleReferenceModeChange}
      ></SelectField>
      <p id="calibration-sheet-hint" className="text-xs -mt-2 opacity-80">
        Tool bigger than a sheet of paper?{" "}
        <Link className="underline" href="/calibration-sheet" target="_blank">
          Print a larger calibration sheet
        </Link>{" "}
        (opens in a new tab).
      </p>

      {isPaperPoints && (
        <>
          <p className="text-sm">{dictionary.details.referencePaperCornersHelp}</p>
          <div className="flex flex-col xl:flex-row w-full gap-2">
            <SelectField
              className="w-full"
              label={dictionary.details.paperSize}
              name={"sheet"}
              options={paperSizeOptionsFor(dictionary)}
              value={formData.sheet}
              onChange={handleSheetChange}
            ></SelectField>
          </div>
          {formData.sheet == "custom" && (
            <div className="flex flex-col xl:flex-row w-full gap-2">
              <NumberField
                className="w-full"
                value={formData.width}
                onChange={handleChange}
                label={dictionary.details.width}
                name={"width"}
                numberRange={paperSizeNumberRange}
              ></NumberField>
              <NumberField
                className="w-full"
                value={formData.height}
                onChange={handleChange}
                label={dictionary.details.height}
                name={"height"}
                numberRange={paperSizeNumberRange}
              ></NumberField>
            </div>
          )}
        </>
      )}
      {isPointsMode && (
        <p className="text-sm" id="reference-orientation">
          {oriented
            ? fillTemplate(
                oriented.landscape
                  ? dictionary.details.orientationLandscape
                  : dictionary.details.orientationPortrait,
                { width: oriented.width, height: oriented.height }
              )
            : dictionary.details.orientationAfterCorners}
        </p>
      )}
      {isGridPoints && (
        <>
          <div className="flex flex-row items-start gap-2">
            <p className="text-sm grow">{dictionary.details.referencePointsHelp}</p>
            <button
              id="detect-grid"
              type="button"
              className="btn btn-small"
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

      {isScanMode && (
        <>
          <p className="text-sm">{dictionary.details.referenceScanHelp}</p>
          <NumberField
            className="w-full"
            value={formData.dpi}
            onChange={handleDpiChange}
            label={dictionary.details.scanDpi}
            name={"dpi"}
            numberRange={{ min: 10, max: 10000, step: 0.01 }}
          ></NumberField>
          <p className="text-sm" id="scan-size">
            {dpiSource == "file" && dictionary.details.scanDpiFromFile + " "}
            {scanSize && imageSize
              ? fillTemplate(dictionary.details.scanSize, {
                  width: scanSize.width,
                  height: scanSize.height,
                  pixelsX: imageSize.width,
                  pixelsY: imageSize.height,
                })
              : ""}
          </p>
        </>
      )}

      {!usesPoints && !isScanMode && (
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

      {!usesPoints && !isScanMode && paperSize == "custom" && (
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
      {!usesPoints && !isScanMode && (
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
