"use client";

import { Dictionary } from "@/app/dictionaries";
import Button from "@/components/Button";
import Modal from "@/components/Modal";
import ReferencePointPicker from "@/components/details/ReferencePointPicker";
import SelectField from "@/components/fields/SelectField";
import NumberField from "@/components/fields/NumberField";
import { useDetails } from "@/context/DetailsContext";
import Point from "@/lib/data/Point";
import Orientation from "@/lib/Orientation";
import PaperSize, {
  PaperDimensions,
  paperSizeOfDimensions,
  paperSizeOptionsFor,
} from "@/lib/PaperSize";
import Settings, { inSettings } from "@/lib/opencv/Settings";
import StepName from "@/lib/opencv/processor/steps/StepName";
import { orientedReferenceSize } from "@/lib/opencv/processor/CornerOrder";
import { isQuadrilateral } from "@/lib/opencv/processor/ManualCorners";
import { useEffect, useMemo, useState } from "react";

type Props = {
  dictionary: Dictionary;
  settings: Settings;
  onSettingsChange: (settings: Settings) => void;
};

enum Mode {
  AUTO = "auto",
  CORNERS = "corners",
  SCAN = "scan",
  WHOLE = "whole",
}

const isFullFrame = (corners?: Point[]) =>
  !!corners &&
  corners.length == 4 &&
  corners.every((it) => (it.x == 0 || it.x == 1) && (it.y == 0 || it.y == 1));

const modeOf = (settings: Settings): Mode => {
  if (inSettings(settings).isPaperDetectionSkipped()) return Mode.WHOLE;
  const corners = settings[StepName.FIND_PAPER_OUTLINE]?.manualCorners;
  if (isFullFrame(corners)) return Mode.SCAN;
  if (isQuadrilateral(corners)) return Mode.CORNERS;
  return Mode.AUTO;
};

const sheetOf = (width: number, height: number) => {
  const size = paperSizeOfDimensions(width, height);
  return size != "custom" ? size : paperSizeOfDimensions(height, width);
};

const copyOf = (settings: Settings): Settings =>
  JSON.parse(JSON.stringify(settings));

// Shown above the calibration steps: says how the photo is measured and lets
// the user switch between automatic paper detection and picking the 4 paper
// corners by hand, without going back to the Details page.
const ReferenceSwitcher = ({ dictionary, settings, onSettingsChange }: Props) => {
  const { contextImagePng } = useDetails();
  const mode = modeOf(settings);
  const paper = settings[StepName.EXTRACT_PAPER]?.paperSettings;
  const [open, setOpen] = useState(false);
  const isGrid = settings[StepName.INPUT]?.pointsKind == "grid";
  const needsCorners =
    settings[StepName.INPUT]?.pickCorners == true &&
    !isQuadrilateral(settings[StepName.FIND_PAPER_OUTLINE]?.manualCorners);
  // Coming from Details with "pick the corners": ask for them straight away.
  const [askedOnce, setAskedOnce] = useState(false);
  useEffect(() => {
    if (needsCorners && !askedOnce && contextImagePng) {
      setAskedOnce(true);
      setOpen(true);
    }
  }, [needsCorners, askedOnce, contextImagePng]);

  const description = (() => {
    const size = paper ? `${paper.width} × ${paper.height} mm` : "";
    switch (mode) {
      case Mode.AUTO:
        return needsCorners
          ? `${isGrid ? "Grid rectangle" : "Paper sheet"} ${size}: pick its 4 corners.`
          : `Paper sheet ${size}, edges found automatically.`;
      case Mode.CORNERS:
        return `${isGrid ? "Grid rectangle" : "Paper sheet"} ${size}, measured from 4 corners you picked.`;
      case Mode.SCAN:
        return `Flatbed scan ${size}, measured from its resolution.`;
      default:
        return "Whole image, no paper reference.";
    }
  })();

  const useAutomatic = () => {
    const updated = copyOf(settings);
    updated[StepName.FIND_PAPER_OUTLINE] = {
      ...updated[StepName.FIND_PAPER_OUTLINE],
      manualCorners: [],
    };
    updated[StepName.INPUT] = { ...updated[StepName.INPUT], pickCorners: false, pointsKind: "paper" };
    onSettingsChange(updated);
  };

  const applyCorners = (corners: Point[], width: number, height: number) => {
    const updated = copyOf(settings);
    updated[StepName.EXTRACT_PAPER] = {
      ...updated[StepName.EXTRACT_PAPER],
      paperSettings: { width, height, orientation: Orientation.PORTRAIT },
      paperIndex: 0,
      shrinkPaper: 0,
    };
    updated[StepName.INPUT] = {
      ...updated[StepName.INPUT],
      skipPaperDetection: false,
      pointsKind: isGrid ? "grid" : "paper",
      pickCorners: false,
    };
    updated[StepName.FIND_PAPER_OUTLINE] = {
      ...updated[StepName.FIND_PAPER_OUTLINE],
      manualCorners: corners,
      refineManualCorners: true,
    };
    onSettingsChange(updated);
    setOpen(false);
  };

  return (
    <div id="reference-switcher" className="mb-3 p-2 rounded-md border border-black/20 dark:border-white/30 text-sm">
      <div className="font-semibold">Reference</div>
      <div id="reference-description" className="mb-2">{description}</div>
      <div className="flex flex-row flex-wrap gap-2">
        <Button
          id="pick-corners-button"
          size="medium"
          style="secondary"
          type="button"
          onClick={() => setOpen(true)}
        >
          {mode == Mode.CORNERS
            ? "Re-pick the corners…"
            : needsCorners
            ? "Pick the 4 corners…"
            : "Pick paper corners by hand…"}
        </Button>
        {mode == Mode.CORNERS && (
          <Button
            id="auto-paper-button"
            size="medium"
            style="secondary"
            type="button"
            onClick={useAutomatic}
          >
            Detect paper automatically
          </Button>
        )}
      </div>
      {open && contextImagePng && (
        <CornerPickerDialog
          dictionary={dictionary}
          png={contextImagePng}
          initialCorners={
            mode == Mode.CORNERS
              ? settings[StepName.FIND_PAPER_OUTLINE].manualCorners
              : []
          }
          initialWidth={paper?.width ?? 215.9}
          initialHeight={paper?.height ?? 279.4}
          grid={isGrid}
          onApply={applyCorners}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
};

type DialogProps = {
  dictionary: Dictionary;
  png: ArrayBuffer;
  initialCorners: Point[];
  initialWidth: number;
  initialHeight: number;
  onApply: (corners: Point[], width: number, height: number) => void;
  onClose: () => void;
  // Corners of a grid rectangle (no snapping to the paper, fixed size).
  grid?: boolean;
};

const CornerPickerDialog = ({
  dictionary,
  png,
  initialCorners,
  initialWidth,
  initialHeight,
  onApply,
  onClose,
  grid,
}: DialogProps) => {
  const blob = useMemo(() => new Blob([png], { type: "image/png" }), [png]);
  const [corners, setCorners] = useState<Point[]>(initialCorners);
  const portraitWidth = Math.min(initialWidth, initialHeight);
  const portraitHeight = Math.max(initialWidth, initialHeight);
  const [sheet, setSheet] = useState<string>(sheetOf(portraitWidth, portraitHeight));
  const [width, setWidth] = useState(portraitWidth);
  const [height, setHeight] = useState(portraitHeight);
  const [imageSize, setImageSize] = useState<{ width: number; height: number }>();

  useEffect(() => {
    let cancelled = false;
    createImageBitmap(blob).then((bitmap) => {
      if (!cancelled) setImageSize({ width: bitmap.width, height: bitmap.height });
      bitmap.close();
    });
    return () => {
      cancelled = true;
    };
  }, [blob]);

  const oriented =
    imageSize && corners.length == 4
      ? orientedReferenceSize(corners, imageSize, width, height)
      : undefined;

  const onSheetChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const value = event.target.value;
    setSheet(value);
    const dimensions = PaperDimensions[value as PaperSize];
    if (dimensions) {
      setWidth(Math.min(dimensions.width, dimensions.height));
      setHeight(Math.max(dimensions.width, dimensions.height));
    }
  };

  return (
    <Modal isOpen={true} onClose={onClose} wide>
      <div id="corner-picker-dialog" className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">
          {grid ? "Pick the 4 corners of the grid rectangle" : "Pick the 4 paper corners"}
        </h2>
        <p className="text-sm">
          {grid
            ? `Click the 4 grid crossings that frame the ${initialWidth} × ${initialHeight} mm rectangle set on Details. Drag a point or use the nudge buttons to fine-tune it; the loupe follows the corner.`
            : "Click each corner of the sheet. Clicks snap to the paper corner; drag a point or use the nudge buttons to fine-tune it. The loupe follows the corner."}
        </p>
        {/* Keep the photo small enough that the whole dialog fits on screen. */}
        <div className="w-full max-w-[min(90vw,42vh)] mx-auto">
          <ReferencePointPicker
            blob={blob}
            points={corners}
            onChange={setCorners}
            snapToPaper={!grid}
          />
        </div>
        {!grid && (
        <div className="flex flex-row gap-2">
          <SelectField
            className="w-full"
            label={dictionary.details.paperSize}
            name={"picker-sheet"}
            options={paperSizeOptionsFor(dictionary)}
            value={sheet}
            onChange={onSheetChange}
          />
          {sheet == "custom" && (
            <>
              <NumberField
                className="w-full"
                value={width}
                onChange={(e) => setWidth(Number(e.target.value))}
                label={dictionary.details.width}
                name={"picker-width"}
                numberRange={{ min: 1, max: 100000, step: 0.1 }}
              />
              <NumberField
                className="w-full"
                value={height}
                onChange={(e) => setHeight(Number(e.target.value))}
                label={dictionary.details.height}
                name={"picker-height"}
                numberRange={{ min: 1, max: 100000, step: 0.1 }}
              />
            </>
          )}
        </div>
        )}
        <p className="text-sm" id="picker-orientation">
          {oriented
            ? `Measured ${oriented.landscape ? "landscape" : "portrait"}: ${oriented.width} × ${oriented.height} mm.`
            : `${4 - corners.length} corner(s) left to pick.`}
        </p>
        <div className="flex flex-row gap-2 justify-end">
          <Button size="medium" style="secondary" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button
            id="apply-corners-button"
            size="medium"
            type="button"
            style={oriented ? "primary" : "disabled"}
            onClick={() => oriented && onApply(corners, oriented.width, oriented.height)}
          >
            Use these corners
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default ReferenceSwitcher;
