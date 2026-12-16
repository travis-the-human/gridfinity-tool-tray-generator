"use client";

import { useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { POINT_SCALE_THREEJS } from "@/lib/data/Point";
import { DrawerParams, drawerMarginOf } from "@/lib/replicad/model/item/drawer/Drawer";
import { useActiveDrawer } from "../ActiveDrawer";
import { useEditorContext } from "../EditorContext";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";

// Fits the orthographic camera to the whole drawer: the first time a drawer
// is shown, and when "zoom all" is pressed. Selecting items, resizing panels
// or changing the drawer leave the view alone.
const FitCameraToDrawer = () => {
  const { camera, size, invalidate, controls } = useThree();
  const { drawer } = useActiveDrawer();
  const { zoomAllRequest } = useEditorContext();
  const fitted = useRef<string>();
  const params: DrawerParams | undefined = drawer?.params;
  const margin = params ? drawerMarginOf(params) : { x: 0, y: 0 };
  // Room around the drawer for the dimension labels.
  const width = params ? (params.xCount * params.gridSize + 2 * margin.x) * 1.35 : 0;
  const length = params ? (params.yCount * params.gridSize + 2 * margin.y) * 1.2 : 0;

  useEffect(() => {
    if (!width || !("isOrthographicCamera" in camera) || size.width == 0) return;
    const key = `${drawer?.id}:${zoomAllRequest}`;
    if (fitted.current == key) return;
    const firstFit = fitted.current == undefined || !fitted.current.startsWith(`${drawer?.id}:`);
    fitted.current = key;
    if (!firstFit || zoomAllRequest > 0) {
      // Centre the drawer again, keeping the viewing direction.
      const orbit = controls as unknown as OrbitControlsImpl | null;
      if (orbit?.target) {
        const offset = camera.position.clone().sub(orbit.target);
        orbit.target.set(0, 0, 0);
        camera.position.copy(offset);
        orbit.update();
      }
    }
    camera.zoom = Math.min(
      (size.width * 0.85) / (width * POINT_SCALE_THREEJS),
      (size.height * 0.85) / (length * POINT_SCALE_THREEJS)
    );
    camera.updateProjectionMatrix();
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, length, size.width, size.height, drawer?.id, zoomAllRequest]);

  return null;
};

export default FitCameraToDrawer;
