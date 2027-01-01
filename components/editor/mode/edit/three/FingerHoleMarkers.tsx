"use client";

import React from "react";
import { POINT_SCALE_THREEJS } from "@/lib/data/Point";
import Item from "@/lib/replicad/model/Item";
import ItemType from "@/lib/replicad/model/ItemType";
import Contour from "@/lib/replicad/model/item/contour/Contour";
import { fingerHoleSettingsOf } from "@/lib/replicad/model/item/contour/CutoutParams";
import { useModelDataContext } from "@/components/editor/ModelDataContext";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import { useEditorContext } from "@/components/editor/EditorContext";
import { fingerHolesRowOf } from "@/lib/replicad/model/Children";
import Gridfinity, { maxCutoutDepthOf } from "@/lib/replicad/model/item/gridfinity/Gridfinity";
import { useThemeColors } from "@/lib/theme/ThemeColors";

type Props = {
  item: Item;
};

// Finger holes shown in the editing view as plain cylinders (position, size
// and depth), in the cutout's own frame so they move with it. The real holes
// are only cut when rendering.
const FingerHoleMarkers = ({ item }: Props) => {
  const theme = useThemeColors();
  const { modelData } = useModelDataContext();
  const { selectedId } = useEditorContext();
  // Highlighted while their row in the tree is selected.
  const rowSelected = selectedId == fingerHolesRowOf(item)?.id;
  if (item.type != ItemType.Contour) return null;
  const contour = item as Item & Contour;
  if (!contour.cutout) return null;
  const holes = fingerHoleSettingsOf(contour.cutout);
  if (holes.positions.length == 0 || holes.diameter <= 0) return null;
  const parentId = forModelData(modelData).findParentId(item.id);
  const parent = parentId ? forModelData(modelData).findById(parentId) : undefined;
  const maxDepth =
    parent?.type == ItemType.Gridfinity ? maxCutoutDepthOf(parent as Item & Gridfinity) : Infinity;
  const depth = Math.max(0.1, Math.min(contour.height + holes.depth, maxDepth));
  const radius = holes.diameter / 2;
  return (
    <group scale={[POINT_SCALE_THREEJS, POINT_SCALE_THREEJS, POINT_SCALE_THREEJS]}>
      {holes.positions.map((p, i) => (
        <mesh
          key={i}
          // Cylinders are built along Y; turn them upright (Z) and hang them
          // from the top surface (z = 0) down to the hole's depth.
          position={[p.x, p.y, -depth / 2 + 0.05]}
          rotation={[Math.PI / 2, 0, 0]}
          renderOrder={10}
        >
          <cylinderGeometry args={[radius, radius, depth, 40]} />
          <meshBasicMaterial color={rowSelected ? theme.viewSelected : theme.warning} transparent opacity={rowSelected ? 0.9 : 0.6} depthWrite={false} depthTest={false} />
        </mesh>
      ))}
    </group>
  );
};

export default FingerHoleMarkers;
