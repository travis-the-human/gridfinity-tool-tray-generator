"use client";

import React, { useMemo } from "react";
import { BufferGeometry, ExtrudeGeometry, Shape, Vector3 } from "three";
import { POINT_SCALE_THREEJS } from "@/lib/data/Point";
import Item from "@/lib/replicad/model/Item";
import ItemType from "@/lib/replicad/model/ItemType";
import Contour from "@/lib/replicad/model/item/contour/Contour";
import { queryContourList } from "@/lib/data/contour/ContourPoints";
import { useModelDataContext } from "@/components/editor/ModelDataContext";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import Gridfinity, { maxCutoutDepthOf } from "@/lib/replicad/model/item/gridfinity/Gridfinity";
import { useThemeColors } from "@/lib/theme/ThemeColors";

type Props = { item: Item };

// A faint "ghost" of the tool standing in its pocket: the tool's outline
// from the pocket floor up to the tool's height, so you can see how far it
// sticks up above the organizer. In the cutout's frame (z = 0 at the top).
const ToolHeightGhost = ({ item }: Props) => {
  const theme = useThemeColors();
  const { modelData } = useModelDataContext();
  const contour = item.type == ItemType.Contour ? (item as Item & Contour) : undefined;
  const toolHeight = contour?.toolHeight;
  const parentId = contour ? forModelData(modelData).findParentId(item.id) : undefined;
  const parent = parentId ? forModelData(modelData).findById(parentId) : undefined;
  const organizer = parent?.type == ItemType.Gridfinity ? (parent as Item & Gridfinity) : undefined;
  const depth = contour && organizer ? Math.min(contour.height, maxCutoutDepthOf(organizer)) : contour?.height ?? 0;

  const geometry = useMemo(() => {
    if (!contour || !toolHeight || toolHeight <= 0 || !contour.points?.length) return undefined;
    const { contour: outer } = queryContourList(contour.points).findLargestContourOf();
    if (!outer || outer.points.length < 3) return undefined;
    const shape = new Shape(outer.points.map((p) => ({ x: p.x, y: p.y }) as any));
    const body = new ExtrudeGeometry(shape, { depth: toolHeight, bevelEnabled: false });
    // Only the outline at the floor and at the tool's top, not every facet.
    const ring = (z: number) =>
      new BufferGeometry().setFromPoints(outer.points.map((p) => new Vector3(p.x, p.y, z)));
    return { body, bottom: ring(0), top: ring(toolHeight) };
  }, [contour, toolHeight]);

  if (!geometry || !organizer?.params.keepFull) return null;
  return (
    <group scale={[POINT_SCALE_THREEJS, POINT_SCALE_THREEJS, POINT_SCALE_THREEJS]} position={[0, 0, -depth * POINT_SCALE_THREEJS]}>
      <mesh geometry={geometry.body} raycast={() => null}>
        <meshBasicMaterial color={theme.warning} transparent opacity={0.12} depthWrite={false} />
      </mesh>
      <lineLoop geometry={geometry.top} raycast={() => null}>
        <lineBasicMaterial color={theme.warning} />
      </lineLoop>
      <lineLoop geometry={geometry.bottom} raycast={() => null}>
        <lineBasicMaterial color={theme.warning} transparent opacity={0.5} />
      </lineLoop>
    </group>
  );
};

export default ToolHeightGhost;
