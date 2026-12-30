"use client";

import { Dictionary } from "@/app/dictionaries";
import { useEditorContext } from "@/components/editor/EditorContext";
import React, { useState } from "react";
import ContourImportDialog from "../../contour-import/ContourImportDialog";
import Gridfinity, { gridfinityHeightOf } from "@/lib/replicad/model/item/gridfinity/Gridfinity";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import { contourItemFromContext } from "@/lib/replicad/model/item/contour/Contour";
import EditorHistoryType from "@/components/editor/history/EditorHistoryType";
import { useModelDataContext } from "@/components/editor/ModelDataContext";
import Item from "@/lib/replicad/model/Item";
import ItemType from "@/lib/replicad/model/ItemType";
import getItemTypeIconFor from "../../icon/itemType/Icons";
import ActionButton from "../../../../../ui/action/ActionButton";
import { Context } from "@/context/DetailsContext";
import { useUserPreference } from "@/lib/preferences/useUserPreference";
import UserPreference from "@/lib/preferences/UserPreference";
import { modifyContourList } from "@/lib/data/contour/ContourPoints";
import { alignedCutoutOf } from "@/lib/replicad/model/item/contour/AutoAlign";
import { defaultCutoutParams } from "@/lib/replicad/model/item/contour/CutoutParams";

type Props = {
  dictionary: Dictionary;
  selectedItem?: Item;
};

const AddContour = ({ dictionary, selectedItem }: Props) => {
  const { modelData, setModelData } = useModelDataContext();
  const { setSelectedId, setInputFieldFocused } = useEditorContext();

  const [openImportDialog, setOpenImportDialog] = useState(false);
  const { value: autoScale } = useUserPreference(
    UserPreference.AUTO_SCALE_ALONG_NORMALS_ON_CONTOUR_IMPORT
  );
  const { value: autoScaleValue } = useUserPreference(
    UserPreference.AUTO_SCALE_ALONG_NORMALS_ON_CONTOUR_IMPORT_VALUE
  );

  const targetId = forModelData(modelData).getParentIdForObjectCreation(selectedItem);
  const target = targetId ? forModelData(modelData).findById(targetId) : undefined;
  const targetOrganizer =
    target?.type == ItemType.Gridfinity ? (target as Item & Gridfinity) : undefined;

  const openContourDialog = () => {
    setInputFieldFocused(true);
    setOpenImportDialog(true);
  };

  const onContourSelect = (
    detailsContext: Context,
    contourIndex: number,
    height: number,
    rotate: boolean
  ) => {
    const { addItem, getParentIdForObjectCreation: parentIdForObjectCreation } =
      forModelData(modelData);

    const parentId = parentIdForObjectCreation(selectedItem);
    const fromContext = contourItemFromContext(detailsContext, contourIndex, height);
    // Turned so the tool lies straight along X (not at the traced angle): along
    // the axis saved with its pocket depths, else the tightest rectangle's.
    // The saved axis is in photo coordinates, which the cutout flips in Y.
    const savedAxis = detailsContext.zones ? (detailsContext.zones.angle * Math.PI) / 180 : undefined;
    let item = {
      ...alignedCutoutOf(fromContext, savedAxis),
      name: detailsContext.details.name || "Tool Pocket",
      cutout: defaultCutoutParams(),
    };
    const parent = parentId ? forModelData(modelData).findById(parentId) : undefined;
    if (parent?.type == ItemType.Gridfinity) {
      // Cutouts start at the top surface of their organizer.
      item = {
        ...item,
        translation: { x: 0, y: 0, z: gridfinityHeightOf(modelData, parentId) },
        // Along Y when it only fits that way, or the organizer is longer in Y.
        // Rotations are stored in degrees.
        rotation: rotate ? { x: 0, y: 0, z: 90 } : item.rotation,
      };
    }
    if (autoScale) {
      item = {
        ...item,
        points: modifyContourList(item.points).scaleAlongNormal(
          autoScaleValue as number
        ),
      };
    }
    setModelData(addItem(item, parentId), EditorHistoryType.OBJ_ADDED, item.id);
    setSelectedId(item.id);
  };

  return (
    <>
      <ActionButton
        dictionary={dictionary}
        id={"add-contour-button"}
        onClick={openContourDialog}
        icon={getItemTypeIconFor(ItemType.Contour)}
        label="Tool Pocket"
        tooltip="Add one of your saved Tools as a tool pocket in the selected organizer"
      ></ActionButton>

      <ContourImportDialog
        dictionary={dictionary}
        isOpen={openImportDialog}
        onClose={() => setOpenImportDialog(false)}
        onContourSelect={onContourSelect}
        organizer={targetOrganizer}
      ></ContourImportDialog>
    </>
  );
};

export default AddContour;
