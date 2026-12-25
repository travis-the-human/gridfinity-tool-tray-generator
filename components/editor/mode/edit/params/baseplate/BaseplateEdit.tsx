"use client";

import { Dictionary } from "@/app/dictionaries";
import React, { ChangeEvent, useMemo } from "react";
import EditField from "../../../EditField";
import SelectField from "@/components/fields/SelectField";
import CheckboxField from "@/components/fields/CheckboxField";
import Item from "@/lib/replicad/model/Item";
import Baseplate, {
  BaseplateParams,
  BaseplateSplitMode,
} from "@/lib/replicad/model/item/baseplate/Baseplate";
import { baseplateLayoutOf } from "@/lib/replicad/model/item/baseplate/BaseplateLayout";
import { PrinterBed } from "@/lib/replicad/model/item/gridfinity/BedSplit";
import { drawerMarginOf } from "@/lib/replicad/model/item/drawer/Drawer";
import { useModelDataContext } from "@/components/editor/ModelDataContext";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import EditorHistoryType from "@/components/editor/history/EditorHistoryType";
import { drawerOfItem } from "@/components/editor/ActiveDrawer";
import { useEditorContext } from "@/components/editor/EditorContext";

import { clipPositionsOf, clipsEnabled } from "@/lib/replicad/model/item/baseplate/BaseplateJoints";
import { CLIP } from "@/lib/replicad/draw/Joints";
import ColorSwatches from "@/components/fields/ColorSwatches";
import { DEFAULT_PART_COLOR } from "@/lib/data/FilamentColors";

type Props = {
  dictionary: Dictionary;
  item: Item & Baseplate;
};

const MODE_OPTIONS = [
  { value: BaseplateSplitMode.BED, label: "Fit my printer bed (automatic)" },
  { value: BaseplateSplitMode.CELLS, label: "Pieces of at most X × Y cells" },
  { value: BaseplateSplitMode.MANUAL, label: "Split lines I click in the view" },
  { value: BaseplateSplitMode.NONE, label: "One piece" },
];

const BaseplateEdit = ({ item }: Props) => {
  const { modelData, setModelData } = useModelDataContext();
  const { setSelectedId } = useEditorContext();
  const drawer = drawerOfItem(modelData, item.id);
  const params = item.params;
  const layout = useMemo(
    () => (drawer ? baseplateLayoutOf(drawer.params, params) : undefined),
    [drawer, params]
  );
  if (!drawer || !layout) return null;
  const margin = drawerMarginOf(drawer.params);
  const hasDrawer = margin.x > 0 || margin.y > 0;

  const update = (change: Partial<BaseplateParams>) =>
    setModelData(
      forModelData(modelData).updateItem({ ...item, params: { ...params, ...change } }),
      EditorHistoryType.OBJ_UPDATED,
      item.id
    );
  const numberChange = (name: "maxCellsX" | "maxCellsY") => (event: ChangeEvent<HTMLInputElement>) => {
    const value = Number.parseFloat(event.target.value);
    if (Number.isFinite(value) && value >= 1) update({ [name]: Math.floor(value) });
  };
  const bedChange = (name: keyof PrinterBed) => (event: ChangeEvent<HTMLInputElement>) => {
    const value = Number.parseFloat(event.target.value);
    if (Number.isFinite(value) && value >= 0) update({ bed: { ...params.bed, [name]: value } });
  };

  const tooBig = layout.pieces.filter((it) => !it.fits);
  const clips = clipPositionsOf(layout, drawer.params);
  const columns = layout.xBounds.length - 1;
  const rows = layout.yBounds.length - 1;

  return (
    <>
      <div style={{ gridColumn: "span 2" }}>
        <ColorSwatches
          id="baseplate-color"
          value={params.color ?? DEFAULT_PART_COLOR}
          onChange={(color) => update({ color })}
        ></ColorSwatches>
      </div>
      <div style={{ gridColumn: "span 2" }}>
      <SelectField
        label="Split"
        name="baseplateSplitMode"
        options={MODE_OPTIONS}
        value={params.splitMode}
        onChange={(event) => update({ splitMode: event.target.value as BaseplateSplitMode })}
      ></SelectField>
      </div>
      {params.splitMode == BaseplateSplitMode.CELLS && (
        <div className="flex flex-row gap-2">
          <EditField className="w-full" value={params.maxCellsX} onChange={numberChange("maxCellsX")} label="Max cells X" name="baseplateMaxCellsX" numberRange={{ min: 1, max: 100, step: 1 }}></EditField>
          <EditField className="w-full" value={params.maxCellsY} onChange={numberChange("maxCellsY")} label="Max cells Y" name="baseplateMaxCellsY" numberRange={{ min: 1, max: 100, step: 1 }}></EditField>
        </div>
      )}
      <div className="flex flex-row gap-2">
        <EditField className="w-full" value={params.bed.width} onChange={bedChange("width")} label="Bed X (mm)" name="baseplateBedWidth" numberRange={{ min: 50, max: 2000, step: 1 }} tooltip="Printer bed width"></EditField>
        <EditField className="w-full" value={params.bed.depth} onChange={bedChange("depth")} label="Bed Y (mm)" name="baseplateBedDepth" numberRange={{ min: 50, max: 2000, step: 1 }} tooltip="Printer bed depth"></EditField>
        <EditField className="w-full" value={params.bed.margin} onChange={bedChange("margin")} label="Margin" name="baseplateBedMargin" numberRange={{ min: 0, max: 50, step: 1 }} tooltip="Space kept clear around each piece on the bed"></EditField>
      </div>
      <div className="span-all flex flex-col gap-1" id="baseplate-fill">
        <CheckboxField
          value={params.fillDrawer && hasDrawer}
          onChange={(event) => update({ fillDrawer: event.target.checked })}
          label="Fill the gap between the grid and the drawer walls"
          name="baseplateFillDrawer"
        ></CheckboxField>
        <p className="text-xs opacity-70">
          {hasDrawer
            ? params.fillDrawer
              ? `The outer pieces grow by ${margin.x.toFixed(1)} mm left and right and ${margin.y.toFixed(1)} mm front and back (shaded darker in the view).`
              : `Only the grid is printed; ${margin.x.toFixed(1)} × ${margin.y.toFixed(1)} mm stays open at each side.`
            : "The drawer has no inside size, so the plate is exactly the grid. "}
          {!hasDrawer && (
            <button
              type="button"
              className="underline"
              onClick={() => setSelectedId(drawer.id)}
            >
              Set the drawer size
            </button>
          )}
        </p>
      </div>
      {layout.pieces.length > 1 && (
        <div className="span-all flex flex-col gap-1" id="baseplate-clips">
          <CheckboxField
            value={clipsEnabled(params)}
            onChange={(event) => update({ clips: event.target.checked })}
            label="Dovetail clips across the seams"
            name="baseplateClips"
          ></CheckboxField>
          {clipsEnabled(params) && (
            <>
              <EditField
                className="w-full"
                value={params.clipFit ?? CLIP.defaultFit}
                onChange={(event) => {
                  const value = Number.parseFloat(event.target.value);
                  if (Number.isFinite(value) && value >= -0.2 && value <= 0.4) update({ clipFit: value });
                }}
                label="Clip fit (mm a side)"
                name="baseplateClipFit"
                numberRange={{ min: -0.2, max: 0.4, step: 0.01 }}
                tooltip="Gap on each side of the clip; below 0 is a press fit"
              ></EditField>
              <p id="baseplate-clips-summary" className="text-xs opacity-70">
                {clips.length > 0
                  ? `${clips.length} clip${clips.length > 1 ? "s" : ""}, pressed in from below where a seam crosses a cell wall. They export as one extra part, "baseplate-clips". The default fit (−0.02 mm, slightly oversized) came from a test print; if they are too tight or loose on your printer, change it in 0.02 mm steps.`
                  : "No seam crosses a cell wall (every piece is one cell wide along its seams), so there is no room for clips."}
              </p>
            </>
          )}
        </div>
      )}
      <div id="baseplate-summary" className="span-all text-xs">
        <p className={tooBig.length > 0 ? "text-red" : "opacity-80"}>
          {layout.pieces.length == 1
            ? "One piece"
            : `${layout.pieces.length} pieces (${columns} × ${rows})`}
          , largest{" "}
          {Math.max(...layout.pieces.map((it) => it.widthMm)).toFixed(0)} ×{" "}
          {Math.max(...layout.pieces.map((it) => it.depthMm)).toFixed(0)} mm.{" "}
          {tooBig.length > 0
            ? `${tooBig.length} piece${tooBig.length > 1 ? "s do" : " does"} not fit the bed${
                params.splitMode == BaseplateSplitMode.BED ? " even split into single cells" : ""
              }.`
            : "Every piece fits the bed."}
        </p>
        {params.splitMode == BaseplateSplitMode.MANUAL && (
          <p className="opacity-70">
            Click a grid line on the baseplate to add or remove a split there.
          </p>
        )}
      </div>
    </>
  );
};

export default BaseplateEdit;
