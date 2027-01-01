"use client";

import { useModelDataContext } from "@/components/editor/ModelDataContext";
import { activeOrganizerOf, useGridfinitySplitContext } from "../GridfinitySplitContext";
import ThreejsPlane from "./SplitCutPlane";
import { useEditorContext } from "@/components/editor/EditorContext";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import ItemType from "@/lib/replicad/model/ItemType";
import deepEqual from "@/lib/utils/Objects";
import Item from "@/lib/replicad/model/Item";
import Drawer from "@/lib/replicad/model/item/drawer/Drawer";
import { organizerOffsetOf } from "@/lib/replicad/model/item/drawer/DrawerLayout";
import { POINT_SCALE_THREEJS } from "@/lib/data/Point";
import SplitCutPicker from "./SplitCutPicker";
import { useThemeColors } from "@/lib/theme/ThemeColors";

// Cut planes and the clickable split grid for the organizer whose split
// is selected, drawn where that organizer sits on the canvas.
const SplitCutCanvasItem = () => {
  const theme = useThemeColors();
  const { modelData } = useModelDataContext();
  const { selectedId } = useEditorContext();
  const { selected, highlighted } = useGridfinitySplitContext();

  const selectedObject = forModelData(modelData).findById(selectedId);
  if (!selectedObject || selectedObject.type != ItemType.GridfinitySplit) {
    return null;
  }
  const gridfinity = activeOrganizerOf(modelData, selectedId);
  if (!gridfinity) return null;

  const parentId = forModelData(modelData).findParentId(gridfinity.id);
  const parent = parentId ? forModelData(modelData).findById(parentId) : undefined;
  const offset =
    parent?.type == ItemType.Drawer
      ? organizerOffsetOf((parent as Item & Drawer).params, gridfinity)
      : { x: 0, y: 0, z: 0 };

  const hasSeparateHighlight =
    highlighted && selected.find((it) => deepEqual(it, highlighted)) == null;
  return (
    <group
      position={[
        offset.x * POINT_SCALE_THREEJS,
        offset.y * POINT_SCALE_THREEJS,
        offset.z * POINT_SCALE_THREEJS,
      ]}
    >
      {selected.map((it, index) => {
        const isSelected = deepEqual(it, highlighted);
        return (
          <ThreejsPlane
            key={"cut-plane-" + index}
            opacity={1}
            color={isSelected ? theme.viewSelected : theme.viewEdge}
            splitCut={it}
            gridfinityParams={gridfinity.params}
          ></ThreejsPlane>
        );
      })}
      {hasSeparateHighlight && (
        <ThreejsPlane
          key={"cut-plane-highlight"}
          opacity={1}
          color={theme.viewSelected}
          splitCut={highlighted}
          gridfinityParams={gridfinity.params}
        ></ThreejsPlane>
      )}
      <SplitCutPicker params={gridfinity.params}></SplitCutPicker>
    </group>
  );
};

export default SplitCutCanvasItem;
