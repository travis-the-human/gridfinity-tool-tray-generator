"use client";

import React, { ChangeEvent, useMemo, useState } from "react";
import NumberField from "../fields/NumberField";
import SelectField from "../fields/SelectField";
import Button from "../Button";
import {
  CalibrationSheetOptions,
  SHEET_PAGE_SIZES,
  SINGLE_SHEET,
  calibrationSheetFileName,
  calibrationSheetLayout,
  calibrationSheetPdf,
  defaultCalibrationSheetOptions,
  validateOptions,
} from "@/lib/calibration/CalibrationSheet";

type Props = {
  dictionary: any;
};

const PREVIEW_WIDTH = 480;

const CalibrationSheetGenerator = ({ dictionary }: Props) => {
  const labels = dictionary.calibrationSheet;
  const [options, setOptions] = useState<CalibrationSheetOptions>(
    defaultCalibrationSheetOptions()
  );

  const errors = useMemo(() => validateOptions(options), [options]);
  const layout = useMemo(
    () => (errors.length == 0 ? calibrationSheetLayout(options) : undefined),
    [errors, options]
  );

  const onNumberChange = (event: ChangeEvent<HTMLInputElement>) => {
    const value = Number.parseFloat(event.target.value);
    if (Number.isNaN(value)) return;
    setOptions((current) => ({ ...current, [event.target.name]: value }));
  };

  const onPageSizeChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const pageSize = event.target.value;
    setOptions((current) => ({ ...current, pageSize }));
  };

  const onDownload = () => {
    if (errors.length > 0) return;
    const pdf = calibrationSheetPdf(options);
    const blob = new Blob([pdf], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = calibrationSheetFileName(options);
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const pageOptions = [
    ...Object.entries(SHEET_PAGE_SIZES).map(([value, size]) => ({
      value,
      label: `${labels.tiledOn} ${size.name}`,
    })),
    { value: SINGLE_SHEET, label: labels.singleSheet },
  ];

  const scale = layout ? PREVIEW_WIDTH / layout.totalWidth : 1;

  return (
    <div className="m-4 flex flex-col gap-3 max-w-[60vh] mx-auto">
      <p>{labels.description}</p>
      <div className="flex flex-col xl:flex-row w-full gap-2">
        <NumberField
          className="w-full"
          label={labels.interiorWidth}
          name="interiorWidth"
          value={options.interiorWidth}
          onChange={onNumberChange}
          numberRange={{ min: 10, max: 5000, step: 1 }}
        />
        <NumberField
          className="w-full"
          label={labels.interiorHeight}
          name="interiorHeight"
          value={options.interiorHeight}
          onChange={onNumberChange}
          numberRange={{ min: 10, max: 5000, step: 1 }}
        />
      </div>
      <SelectField
        className="w-full"
        label={labels.pageSize}
        name="pageSize"
        options={pageOptions}
        value={options.pageSize}
        onChange={onPageSizeChange}
      />
      <div className="flex flex-col xl:flex-row w-full gap-2">
        <NumberField
          className="w-full"
          label={labels.gridPitch}
          name="gridPitch"
          value={options.gridPitch}
          onChange={onNumberChange}
          numberRange={{ min: 0, max: 100, step: 0.5 }}
        />
        <NumberField
          className="w-full"
          label={labels.frameWidth}
          name="frameWidth"
          value={options.frameWidth}
          onChange={onNumberChange}
          numberRange={{ min: 1, max: 30, step: 0.5 }}
        />
      </div>
      {options.pageSize != SINGLE_SHEET && (
        <div className="flex flex-col xl:flex-row w-full gap-2">
          <NumberField
            className="w-full"
            label={labels.printerMargin}
            name="printerMargin"
            value={options.printerMargin}
            onChange={onNumberChange}
            numberRange={{ min: 0, max: 30, step: 0.5 }}
          />
          <NumberField
            className="w-full"
            label={labels.overlap}
            name="overlap"
            value={options.overlap}
            onChange={onNumberChange}
            numberRange={{ min: 6, max: 60, step: 1 }}
          />
        </div>
      )}

      {errors.length > 0 && (
        <ul className="text-red">
          {errors.map((it) => (
            <li key={it}>{it}</li>
          ))}
        </ul>
      )}

      {layout && (
        <>
          <p id="calibration-sheet-summary">
            {layout.single
              ? `${labels.singlePage}: ${Math.round(layout.pageWidth)} x ${Math.round(
                  layout.pageHeight
                )} mm`
              : `${layout.tiles.length} ${labels.pages} (${layout.rows} x ${layout.columns}), ${
                  layout.pageWidth > layout.pageHeight ? labels.landscape : labels.portrait
                }`}
          </p>
          <svg
            className="w-full h-auto bg-white"
            viewBox={`-4 -4 ${layout.totalWidth * scale + 8} ${layout.totalHeight * scale + 8}`}
          >
            <rect
              x={layout.frame.x * scale}
              y={layout.frame.y * scale}
              width={layout.frame.width * scale}
              height={layout.frame.height * scale}
              fill="#0D0D0E"
            />
            <rect
              x={layout.interior.x * scale}
              y={layout.interior.y * scale}
              width={layout.interior.width * scale}
              height={layout.interior.height * scale}
              fill="#F4F7F5"
            />
            {!layout.single &&
              layout.tiles.map((tile) => (
                <g key={`${tile.row}-${tile.column}`}>
                  <rect
                    x={tile.x * scale}
                    y={tile.y * scale}
                    width={Math.min(tile.width, layout.totalWidth - tile.x) * scale}
                    height={Math.min(tile.height, layout.totalHeight - tile.y) * scale}
                    fill="none"
                    stroke="#1296b6"
                    strokeWidth={1}
                    strokeDasharray="4 2"
                  />
                  <text
                    x={tile.x * scale + 6}
                    y={tile.y * scale + 18}
                    fill="#1296b6"
                    fontSize={12}
                  >
                    {tile.row + 1}/{tile.column + 1}
                  </text>
                </g>
              ))}
          </svg>
          <p className="text-sm">{labels.howToUse}</p>
        </>
      )}

      <Button
        id="download-calibration-sheet"
        type="button"
        style={errors.length == 0 ? "primary" : "disabled"}
        onClick={onDownload}
      >
        <label>{labels.download}</label>
      </Button>
    </div>
  );
};

export default CalibrationSheetGenerator;
