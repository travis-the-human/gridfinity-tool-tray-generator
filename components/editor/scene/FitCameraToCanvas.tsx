"use client";

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { POINT_SCALE_THREEJS } from "@/lib/data/Point";
import { CanvasParams, drawerMarginOf } from "@/lib/replicad/model/item/canvas/Canvas";
import { useActiveCanvas } from "../ActiveCanvas";

// Zooms the orthographic camera so the whole drawer fills most of the
// viewport, when a view opens and whenever the drawer is resized.
const FitCameraToCanvas = () => {
  const { camera, size, invalidate } = useThree();
  const { canvas } = useActiveCanvas();
  const params: CanvasParams | undefined = canvas?.params;
  const margin = params ? drawerMarginOf(params) : { x: 0, y: 0 };
  // Room around the drawer for the dimension labels.
  const width = params ? (params.xCount * params.gridSize + 2 * margin.x) * 1.35 : 0;
  const length = params ? (params.yCount * params.gridSize + 2 * margin.y) * 1.2 : 0;

  useEffect(() => {
    if (!width || !("isOrthographicCamera" in camera) || size.width == 0) return;
    camera.zoom = Math.min(
      (size.width * 0.85) / (width * POINT_SCALE_THREEJS),
      (size.height * 0.85) / (length * POINT_SCALE_THREEJS)
    );
    camera.updateProjectionMatrix();
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, length, size.width, size.height, canvas?.id]);

  return null;
};

export default FitCameraToCanvas;
