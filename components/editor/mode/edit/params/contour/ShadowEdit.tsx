"use client";

import { Dictionary } from "@/app/dictionaries";
import React, { ChangeEvent, useState } from "react";
import TransformEdit from "../TransformEdit";
import EditField from "../../../EditField";
import BooleanOperationEdit from "../BooleanOperationEdit";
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
  const parentId = forModelData(modelData).findParentId(item.id);
  const parent = parentId ? forModelData(modelData).findById(parentId) : undefined;
  const organizer = parent?.type == ItemType.Gridfinity ? (parent as Item & Gridfinity) : undefined;
  const maxDepth = organizer ? maxCutoutDepthOf(organizer) : undefined;
  const depthLimited = isPocket && maxDepth != undefined && item.height > maxDepth + 1e-6;
  const holes = cutout ? fingerHoleSettingsOf(cutout) : undefined;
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
      <BooleanOperationEdit
        dictionary={dictionary}
        item={item}
        onItemChange={onItemChange}
      ></BooleanOperationEdit>
      {item.zones && item.zones.lines.length > 0 && isPocket ? (
        <p id="zone-depths" className="span-all text-sm">
          Depths saved with the tool: {item.zones.depths.join(" / ")} mm. Change
          them on the Tools page (Depths) and add the tool again.
        </p>
      ) : (
        <EditField
          value={item.height}
          onChange={handleNumberChange("height")}
          label={isPocket ? "Depth (mm)" : "Height (mm)"}
          name={"height"}
          numberRange={{ min: 0.1, max: 1000, step: 0.1 }}
        ></EditField>
      )}
      {depthLimited && (
        <p id="depth-limited" className="span-all text-sm text-red">
          {depthLimitTextOf(organizer!, organizer!.name)} This tool cutout is
          limited to {maxDepth!.toFixed(1)} mm.
        </p>
      )}

      {isPocket && !hasShell && (
        <>
          <CheckboxField
            value={!!cutout}
            onChange={onCutoutToggle}
            label={"Tool cutout options"}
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
              <h4 className="span-all mt-1 opacity-70">Finger holes</h4>
              <div className="span-all text-sm" style={{ display: "flex", flexDirection: "row", gap: "0.75rem", alignItems: "center" }}>
                <span id="finger-hole-summary">
                  {holes && holes.positions.length > 0
                    ? `${holes.positions.length} hole${holes.positions.length == 1 ? "" : "s"}, ${holes.diameter} mm across, ${holeDepthText}`
                    : "None"}
                </span>
                <Button
                  id="place-finger-holes"
                  size="medium"
                  style="secondary"
                  type="button"
                  onClick={() => setHolesOpen(true)}
                >
                  Place finger holes…
                </Button>
              </div>
              {holesOpen && (
                <FingerHoleDialog itemId={item.id} onClose={() => setHolesOpen(false)} />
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
