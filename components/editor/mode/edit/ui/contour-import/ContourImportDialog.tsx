"use client";

import { Dictionary } from "@/app/dictionaries";
import React, { ChangeEvent, useCallback, useEffect, useMemo, useState } from "react";
import DetailsContextContourSelect from "./DetailsContextContourSelect";
import Button from "@/components/Button";
import Modal from "@/components/Modal";
import { useEditorContext } from "../../../../EditorContext";
import NumberField from "@/components/fields/NumberField";
import { Context } from "@/context/DetailsContext";
import ContourPointPreview from "./ContourPointPreview";
import AutoScaleAlongNormal from "./AutoScaleAlongNormal";
import { contourOutlineOf } from "@/context/DetailsContext";
import Item from "@/lib/replicad/model/Item";
import Gridfinity, {
  depthLimitTextOf,
  maxCutoutDepthOf,
} from "@/lib/replicad/model/item/gridfinity/Gridfinity";
import {
  cellsNeededFor,
  fitsOrganizer,
  outlineSizeOf,
} from "@/lib/replicad/model/item/contour/CutoutFit";
import { defaultCutoutParams } from "@/lib/replicad/model/item/contour/CutoutParams";
import { alignedPointsOf } from "@/lib/replicad/model/item/contour/AutoAlign";
import { startingDepthOf } from "@/lib/Details";

type Props = {
  dictionary: Dictionary;
  isOpen: boolean;
  onClose: () => void;
  onContourSelect: (
    detailsContext: Context,
    contourIndex: number,
    height: number,
    rotate: boolean
  ) => void;
  // The organizer the cutout goes into, to check that it fits.
  organizer?: Item & Gridfinity;
};

const ContourImportDialog = ({
  dictionary,
  isOpen,
  onClose,
  onContourSelect,
  organizer,
}: Props) => {
  const { setInputFieldFocused } = useEditorContext();
  const [shadowHeight, setShadowHeight] = useState(10);
  const [detailsContext, setDetailsContext] = useState<Context>();
  const [contourIndex, setContourIndex] = useState<number>(0);

  const onModalClose = useCallback(() => {
    setContourIndex(0);
    setDetailsContext(undefined);
    setInputFieldFocused(false);
    onClose();
  }, [onClose, setInputFieldFocused]);

  const fitInfo = useMemo(() => {
    if (!detailsContext || detailsContext.contours.length == 0) return undefined;
    const outline = contourOutlineOf(detailsContext, contourIndex);
    // Sizes of the outline as it will be placed: turned onto the X axis.
    const size = outlineSizeOf(alignedPointsOf(outline.outline.points));
    const cutout = defaultCutoutParams();
    const options = {
      gridSize: organizer?.params.gridSize ?? 42,
      wallThickness: organizer?.params.wallThickness ?? 1.2,
      clearance: cutout.clearance,
      chamfer: cutout.chamfer,
    };
    return {
      size,
      needed: cellsNeededFor(size, options),
      fit: organizer
        ? fitsOrganizer(size, organizer.params.xSize, organizer.params.ySize, options)
        : undefined,
      thickness: detailsContext.details.thickness,
    };
  }, [detailsContext, contourIndex, organizer]);

  // The tool's ideal pocket depth (else its height) is the default depth.
  useEffect(() => {
    const saved = detailsContext?.zones?.depths;
    const starting = startingDepthOf(detailsContext?.details);
    if (saved && saved.length > 0) setShadowHeight(Math.max(...saved));
    else if (starting) setShadowHeight(starting);
  }, [detailsContext]);
  const savedDepths = detailsContext?.zones?.depths;

  const onImport = useCallback(() => {
    if (detailsContext) {
      const rotate = !!fitInfo?.fit?.fits && !!fitInfo.fit.rotated;
      onContourSelect(detailsContext, contourIndex, shadowHeight, rotate);
      onModalClose();
    }
  }, [
    detailsContext,
    onContourSelect,
    contourIndex,
    shadowHeight,
    onModalClose,
    fitInfo,
  ]);

  const onHeightChange = (event: ChangeEvent<HTMLInputElement>) => {
    setShadowHeight(parseFloat(event.target.value));
  };

  const onDetailsContextSelect = useCallback(
    (context: Context, contourIndex: number) => {
      setDetailsContext(context);
      setContourIndex(contourIndex);
    },
    []
  );

  return (
    <>
      <Modal isOpen={isOpen} onClose={onModalClose}>
        <ContourPointPreview
          context={detailsContext}
          contourIndex={contourIndex}
        ></ContourPointPreview>
        <DetailsContextContourSelect
          dictionary={dictionary}
          onSelect={onDetailsContextSelect}
        ></DetailsContextContourSelect>
        {fitInfo && (
          <div id="cutout-size-info" className="text-sm my-2 p-2 rounded-md bg-gray/20">
            <p>
              Outline <b>{fitInfo.size.width.toFixed(1)} × {fitInfo.size.length.toFixed(1)} mm</b>
              {fitInfo.thickness ? `, ${fitInfo.thickness} mm tall` : ""}.
            </p>
            <p className="opacity-80">
              Needs at least {fitInfo.needed.x} × {fitInfo.needed.y} cells
              {fitInfo.needed.rotated ? " (turned 90°)" : ""} with the default
              clearance and chamfer.
            </p>
            {fitInfo.fit && organizer && (
              <p className={fitInfo.fit.fits ? "text-ok" : "text-red"}>
                {fitInfo.fit.fits
                  ? fitInfo.fit.rotated
                    ? `Fits ${organizer.name} (${organizer.params.xSize} × ${organizer.params.ySize}); it will be placed along Y.`
                    : `Fits ${organizer.name} (${organizer.params.xSize} × ${organizer.params.ySize}); it will be placed along X.`
                  : `Too big for ${organizer.name} (${organizer.params.xSize} × ${organizer.params.ySize}): make the organizer at least ${fitInfo.needed.x} × ${fitInfo.needed.y}.`}
              </p>
            )}
          </div>
        )}
        {savedDepths && savedDepths.length > 0 ? (
          <p id="saved-tool-depths" className="text-sm my-2">
            {savedDepths.length > 1
              ? `Pocket depths saved with the tool: ${savedDepths.join(" / ")} mm (deepest ${shadowHeight} mm).`
              : `Pocket depth saved with the tool: ${savedDepths[0]} mm.`}{" "}
            Change them on the Tools page (Depths).
          </p>
        ) : (
          <NumberField
            label={"Tool Pocket depth (mm)"}
            name={"shadow-height"}
            value={shadowHeight}
            onChange={onHeightChange}
            numberRange={{ min: 0, max: 10000, step: 0.01 }}
          ></NumberField>
        )}
        {organizer && shadowHeight > maxCutoutDepthOf(organizer) + 1e-6 && (
          <p id="add-cutout-depth-limit" className="text-sm text-red mt-1">
            {depthLimitTextOf(organizer, organizer.name)} This tool cutout will be
            limited to {maxCutoutDepthOf(organizer).toFixed(1)} mm; make the
            organizer taller to fit the full depth.
          </p>
        )}
        <AutoScaleAlongNormal></AutoScaleAlongNormal>
        <Button
          className="mt-4"
          onClick={onImport}
          style={detailsContext ? "primary" : "disabled"}
        >
          <span>Add tool pocket</span>
        </Button>
      </Modal>
    </>
  );
};

export default ContourImportDialog;
