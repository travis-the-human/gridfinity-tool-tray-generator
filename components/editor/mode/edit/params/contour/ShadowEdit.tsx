"use client";

import { Dictionary } from "@/app/dictionaries";
import FieldNote from "@/components/fields/FieldNote";
import React, { ChangeEvent, useState } from "react";
import TransformEdit from "../TransformEdit";
import EditField from "../../../EditField";
import { organizerIssuesOf, toolStandOutOf } from "@/lib/replicad/model/item/drawer/DrawerLayout";
import Item from "@/lib/replicad/model/Item";
import Contour from "@/lib/replicad/model/item/contour/Contour";
import CheckboxField from "@/components/fields/CheckboxField";
import CutoutParams, {
  defaultCutoutParams,
} from "@/lib/replicad/model/item/contour/CutoutParams";
import BooleanOperation from "@/lib/replicad/model/BooleanOperation";
import FingerHoleDialog from "./FingerHoleDialog";
import { fingerHoleSettingsOf } from "@/lib/replicad/model/item/contour/CutoutParams";
import Button from "@/components/Button";
import { useModelDataContext } from "@/components/editor/ModelDataContext";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import ItemType from "@/lib/replicad/model/ItemType";
import Gridfinity, {
  depthLimitTextOf,
  maxCutoutDepthOf,
} from "@/lib/replicad/model/item/gridfinity/Gridfinity";
import { organizerFrameOf, toOrganizerFrame } from "@/lib/replicad/model/item/GroupFrames";

type Props = {
  dictionary: Dictionary;
  item: Item & Contour;
  onItemChange: (item: Item) => void;
};

const ContourEdit = ({ dictionary, item, onItemChange }: Props) => {
  const handleNumberChange = (name: string) => {
    return (event: ChangeEvent<HTMLInputElement>) => {
      const value = Number.parseFloat(event.target.value);
      const updatedParams = { ...item, [name]: value };
      onItemChange(updatedParams);
    };
  };

  const isPocket =
    item.booleanOperation == undefined ||
    item.booleanOperation == BooleanOperation.CUT;
  const hasShell = !!item.modifications && item.modifications.length > 0;
  const cutout = item.cutout;
  const { modelData } = useModelDataContext();
  const [holesOpen, setHolesOpen] = useState(false);
  // The organizer floor never gets thinner than its wall thickness: deeper
  // pockets and finger holes are cut short (see ModelProcessor).
  const { findParentId, findById } = forModelData(modelData);
  const placed = organizerFrameOf(item.id, findParentId, (id) => findById(id));
  const organizer = placed?.organizer;
  const maxDepth = organizer ? maxCutoutDepthOf(organizer) : undefined;
  const depthLimited = isPocket && maxDepth != undefined && item.height > maxDepth + 1e-6;
  const holes = cutout ? fingerHoleSettingsOf(cutout) : undefined;
  // How far the tool stands above the organizer top, and whether it clears
  // the drawer's top.
  const standOut = placed ? toolStandOutOf(placed.organizer, toOrganizerFrame(item, placed.frame)) : undefined;
  const drawerId = organizer ? forModelData(modelData).findParentId(organizer.id) : undefined;
  const drawer = drawerId ? forModelData(modelData).findById(drawerId) : undefined;
  const toolIssue =
    drawer?.type == ItemType.Drawer
      ? organizerIssuesOf(drawer as any).find((it) => it.itemId == item.id)?.message
      : undefined;
  // How far below the pocket floor the holes really go.
  const holeRoom =
    holes && maxDepth != undefined ? Math.max(0, maxDepth - Math.min(item.height, maxDepth)) : undefined;
  const holeDepthText =
    holes && holeRoom != undefined && holes.depth > holeRoom + 1e-6
      ? `${holeRoom.toFixed(1)} mm below the floor (limited from ${holes.depth} mm by the organizer floor)`
      : `${holes?.depth ?? 0} mm below the floor`;

  const updateCutout = (changes: Partial<CutoutParams>) => {
    onItemChange({ ...item, cutout: { ...(cutout ?? defaultCutoutParams()), ...changes } });
  };

  const handleCutoutNumber = (name: keyof CutoutParams) => {
    return (event: ChangeEvent<HTMLInputElement>) => {
      const value = Number.parseFloat(event.target.value);
      if (Number.isNaN(value)) return;
      updateCutout({ [name]: value });
    };
  };

  const onCutoutToggle = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.checked) {
      onItemChange({ ...item, cutout: defaultCutoutParams() });
    } else {
      const { cutout, ...rest } = item;
      onItemChange(rest as Item);
    }
  };

  return (
    <>
      <h4 className="span-all mt-1 opacity-70">Pocket</h4>
      <EditField
        value={item.height}
        onChange={(event) => {
          const value = Number.parseFloat(event.target.value);
          if (!Number.isFinite(value) || value <= 0) return;
          // Depth zones keep their proportions: the deepest becomes the new depth.
          if (item.zones && item.zones.depths.length > 0 && item.height > 0) {
            const scale = value / item.height;
            onItemChange({
              ...item,
              height: value,
              zones: { ...item.zones, depths: item.zones.depths.map((it) => Math.round(it * scale * 10) / 10) },
            } as Item);
          } else {
            onItemChange({ ...item, height: value });
          }
        }}
        label={isPocket ? "Pocket depth (mm)" : "Height (mm)"}
        name={"height"}
        numberRange={{ min: 0.1, max: 1000, step: 0.1 }}
        tooltip="How deep the pocket is. It starts at the tool's height (full depth); a shallower pocket still holds most tools."
        state={depthLimited ? "warning" : undefined}
        notes={
          <>
            {item.zones && item.zones.lines.length > 0 && isPocket && (
              <FieldNote id="zone-depths">
                Depth zones: {item.zones.depths.join(" / ")} mm (changing the depth keeps their proportions; edit them on
                the Tools page, Depths, and add the tool again).
              </FieldNote>
            )}
            {depthLimited && (
              <FieldNote kind="warning" id="depth-limited" title={`Pocket depth limited to ${maxDepth!.toFixed(1)} mm`}>
                {depthLimitTextOf(organizer!, organizer!.name)}
              </FieldNote>
            )}
          </>
        }
      ></EditField>
      {isPocket && (
        <EditField
          value={item.toolHeight ?? item.height}
          onChange={(event) => {
            const value = Number.parseFloat(event.target.value);
            if (Number.isFinite(value) && value > 0) onItemChange({ ...item, toolHeight: value } as Item);
          }}
          label={"Tool height (mm)"}
          name={"toolHeight"}
          numberRange={{ min: 0.1, max: 1000, step: 0.1 }}
          tooltip="How tall the tool stands lying in the pocket (as measured). Shown as a faint ghost in the view and checked against the drawer height."
          state={toolIssue ? "error" : undefined}
          notes={
            <>
              {organizer && standOut != undefined && standOut > 0.05 && (
                <FieldNote id="tool-stands-out">
                  The tool sticks up {standOut.toFixed(1)} mm ({(standOut / 25.4).toFixed(2)} in) above the organizer.
                </FieldNote>
              )}
              {toolIssue && (
                <FieldNote kind="error" id="tool-height-warning" title="Too tall for the drawer">
                  {toolIssue}
                </FieldNote>
              )}
            </>
          }
        ></EditField>
      )}

      {isPocket && !hasShell && (
        <>
          <CheckboxField
            value={!!cutout}
            onChange={onCutoutToggle}
            label={"Tool Pocket options"}
            name={"cutoutEnabled"}
          ></CheckboxField>
          {cutout && (
            <>
              <EditField
                value={cutout.clearance}
                onChange={handleCutoutNumber("clearance")}
                label={"Clearance (mm)"}
                name={"cutoutClearance"}
                numberRange={{ min: -5, max: 20, step: 0.05 }}
                tooltip="Gap added all around the traced outline"
              ></EditField>
              <EditField
                value={cutout.chamfer}
                onChange={handleCutoutNumber("chamfer")}
                label={"Lead-in chamfer (mm)"}
                name={"cutoutChamfer"}
                numberRange={{ min: 0, max: 20, step: 0.1 }}
                tooltip="45° chamfer around the top edge of the pocket, so the tool drops in easily. 0 = none."
              ></EditField>
              {/* The old centre notch is only shown on cutouts that use it;
                  finger holes replace it. */}
              {cutout.fingerNotch && (
              <>
              <h4 className="span-all mt-1 opacity-70">Finger notch</h4>
              <CheckboxField
                value={cutout.fingerNotch}
                onChange={(event) =>
                  updateCutout({ fingerNotch: event.target.checked })
                }
                label={"Finger notch"}
                name={"cutoutFingerNotch"}
              ></CheckboxField>
              {cutout.fingerNotch && (
                <>
                  <EditField
                    value={cutout.notchDiameter}
                    onChange={handleCutoutNumber("notchDiameter")}
                    label={"Notch size (mm)"}
                    name={"cutoutNotchDiameter"}
                    numberRange={{ min: 1, max: 200, step: 0.5 }}
                    tooltip="Diameter of the round finger notch"
                  ></EditField>
                  <EditField
                    value={cutout.notchDepth}
                    onChange={handleCutoutNumber("notchDepth")}
                    label={"Notch depth (mm, 0 = full)"}
                    name={"cutoutNotchDepth"}
                    numberRange={{ min: 0, max: 1000, step: 0.5 }}
                  ></EditField>
                  <EditField
                    value={cutout.notchOffsetX}
                    onChange={handleCutoutNumber("notchOffsetX")}
                    label={"Notch offset X (mm)"}
                    name={"cutoutNotchOffsetX"}
                    numberRange={{ min: -1000, max: 1000, step: 0.5 }}
                    tooltip="Notch position relative to the centre of the outline"
                  ></EditField>
                  <EditField
                    value={cutout.notchOffsetY}
                    onChange={handleCutoutNumber("notchOffsetY")}
                    label={"Notch offset Y (mm)"}
                    name={"cutoutNotchOffsetY"}
                    numberRange={{ min: -1000, max: 1000, step: 0.5 }}
                  ></EditField>
                </>
              )}
              </>
              )}
            </>
          )}
        </>
      )}
      <h4 className="span-all mt-1 opacity-70">Position in the organizer</h4>
      <TransformEdit
        dictionary={dictionary}
        item={item}
        onItemChange={onItemChange}
      ></TransformEdit>
    </>
  );
};

export default ContourEdit;
