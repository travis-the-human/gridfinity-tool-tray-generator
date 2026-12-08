"use client";

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { POINT_SCALE_THREEJS } from "@/lib/data/Point";
import { useModelDataContext } from "../ModelDataContext";
import ItemType from "@/lib/replicad/model/ItemType";
import { CanvasParams } from "@/lib/replicad/model/item/canvas/Canvas";

// Zooms the orthographic camera so the whole drawer fills most of the
// viewport, when a view opens and whenever the drawer is resized.
const FitCameraToCanvas = () => {
  const { camera, size, invalidate } = useThree();
  const { modelData } = useModelDataContext();
  const canvas = modelData.items[0];
  const params: CanvasParams | undefined =
    canvas?.type == ItemType.Canvas ? canvas.params : undefined;
  const width = params ? params.xCount * params.gridSize : 0;
  const length = params ? params.yCount * params.gridSize : 0;

  useEffect(() => {
    if (!width || !("isOrthographicCamera" in camera) || size.width == 0) return;
    camera.zoom = Math.min(
      (size.width * 0.85) / (width * POINT_SCALE_THREEJS),
      (size.height * 0.85) / (length * POINT_SCALE_THREEJS)
    );
    camera.updateProjectionMatrix();
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, length, size.width, size.height]);

  return null;
};

export default FitCameraToCanvas;
