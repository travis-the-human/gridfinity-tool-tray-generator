"use client";

import React, { ChangeEvent, useEffect, useMemo, useState } from "react";
import FieldNote, { PanelNotes } from "@/components/fields/FieldNote";
import EditField from "../../../EditField";
import Button from "@/components/Button";
import GridfinityParams from "@/lib/replicad/model/item/gridfinity/GridfinityParams";
import SplitCut from "@/lib/replicad/model/item/gridfinity/SplitCut";
import {
  PrinterBed,
  defaultPrinterBed,
  piecesOfCuts,
  planBedSplit,
} from "@/lib/replicad/model/item/gridfinity/BedSplit";
import { useGridfinitySplitContext } from "../../GridfinitySplitContext";

const STORAGE_KEY = "outline-app.printerBed";

export const loadBed = (): PrinterBed => {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return { ...defaultPrinterBed(), ...JSON.parse(stored) };
    }
  } catch (e) {
    // Storage can be unavailable (private mode, sandboxed frames).
  }
  return defaultPrinterBed();
};

const saveBed = (bed: PrinterBed) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bed));
  } catch (e) {}
};

type Props = {
  params: GridfinityParams;
};

const format = (value: number) => `${Math.round(value * 10) / 10}`;

const PrinterBedSplit = ({ params }: Props) => {
  const [bed, setBed] = useState<PrinterBed>(defaultPrinterBed());
  const { selected, setSelected } = useGridfinitySplitContext();

  useEffect(() => {
    setBed(loadBed());
  }, []);

  const handleChange = (name: keyof PrinterBed) => {
    return (event: ChangeEvent<HTMLInputElement>) => {
      const value = Number.parseFloat(event.target.value);
      if (Number.isNaN(value)) return;
      const updated = { ...bed, [name]: value };
      setBed(updated);
      saveBed(updated);
    };
  };

  const { xSize, ySize, gridSize } = params;

  const plan = useMemo(
    () => planBedSplit(xSize, ySize, gridSize, bed, true),
    [xSize, ySize, gridSize, bed]
  );

  const currentPieces = useMemo(
    () => piecesOfCuts(xSize, ySize, gridSize, selected as SplitCut[], bed),
    [xSize, ySize, gridSize, selected, bed]
  );

  const onAutoSplit = () => {
    setSelected(plan.cuts);
  };

  const onClear = () => {
    setSelected([]);
  };

  const tooLarge = currentPieces.filter((it) => !it.fits).length;

  return (
    <div className="flex flex-col gap-[6px]" id="printer-bed-split">
      <>
        <EditField
          value={bed.width}
          onChange={handleChange("width")}
          label={"Bed X (mm)"}
          name={"bedWidth"}
          numberRange={{ min: 10, max: 2000, step: 1 }}
        ></EditField>
        <EditField
          value={bed.depth}
          onChange={handleChange("depth")}
          label={"Bed Y (mm)"}
          name={"bedDepth"}
          numberRange={{ min: 10, max: 2000, step: 1 }}
        ></EditField>
        <EditField
          value={bed.margin}
          onChange={handleChange("margin")}
          label={"Margin (mm)"}
          name={"bedMargin"}
          numberRange={{ min: 0, max: 100, step: 0.5 }}
          tooltip="Space kept free on each side of the bed (skirt, brim, clips)."
        ></EditField>
        <div className="flex flex-col gap-2 mt-1 [&>*]:w-full">
        <Button
          id="auto-split-bed"
          type="button"
          size="medium"
          style={plan.possible ? "primary" : "disabled"}
          onClick={plan.possible ? onAutoSplit : undefined}
        >
          Auto split for bed
        </Button>
        <Button
          id="clear-split"
          type="button"
          size="medium"
          style="secondary"
          onClick={onClear}
        >
          Clear
        </Button>
        </div>
      </>

      {(!plan.possible || tooLarge > 0) && (
        <PanelNotes>
          <FieldNote kind="error" id="split-too-large" title="Too big for the bed">
            {!plan.possible
              ? "A single grid cell does not fit on this bed."
              : `${tooLarge} piece${tooLarge == 1 ? " is" : "s are"} larger than the bed. Add split lines or use Auto split for bed.`}
          </FieldNote>
        </PanelNotes>
      )}
      <div className="text-sm mt-1" id="split-pieces">
        <p>
          {plan.possible
            ? plan.pieces.length == 1
              ? "Fits the bed without splitting."
              : `Bed needs ${plan.pieces.length} pieces (columns ${plan.columns
                  .map(format)
                  .join(" + ")} × rows ${plan.rows.map(format).join(" + ")} cells).`
            : "A single grid cell does not fit on this bed."}
        </p>
        <p className="font-semibold">
          Now {currentPieces.length} piece{currentPieces.length == 1 ? "" : "s"}
          {tooLarge > 0 ? ` (${tooLarge} too large for the bed)` : ""}:{" "}
          <span className="font-normal">
            {currentPieces
              .map(
                (it, index) =>
                  `${index + 1}) ${format(it.maxX - it.minX)}×${format(it.maxY - it.minY)} cells, ` +
                  `${format(it.widthMm)}×${format(it.depthMm)} mm` +
                  (it.fits ? (it.rotated ? " rotated" : "") : " TOO LARGE")
              )
              .join(" · ")}
          </span>
        </p>
      </div>
    </div>
  );
};

export default PrinterBedSplit;
