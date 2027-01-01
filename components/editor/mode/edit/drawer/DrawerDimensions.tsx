"use client";

import React, { useMemo } from "react";
import { Html } from "@react-three/drei";
import { BufferGeometry, Float32BufferAttribute } from "three";
import Item from "@/lib/replicad/model/Item";
import Drawer, { drawerMarginOf } from "@/lib/replicad/model/item/drawer/Drawer";
import { ORGANIZER_FLOOR } from "@/lib/replicad/model/item/drawer/DrawerLayout";
import { POINT_SCALE_THREEJS } from "@/lib/data/Point";
import { useThemeColors } from "@/lib/theme/ThemeColors";

type Props = {
  drawer: Item & Drawer;
};

const linesGeometry = (segments: number[][]) => {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(segments.flat(), 3));
  return geometry;
};

const format = (mm: number) => (Number.isInteger(mm) ? `${mm}` : mm.toFixed(1));

const labelClass =
  "drawer-dimension px-1.5 py-0.5 rounded bg-white/90 dark:bg-black/80 text-xs whitespace-nowrap";

// Dimension lines along the front and left edges with the cell counts, and
// the grid size and height beside the drawer.
const DrawerDimensions = ({ drawer }: Props) => {
  const theme = useThemeColors();
  const { gridSize, xCount, yCount, depth, drawerWidth, drawerLength } = drawer.params;
  const width = xCount * gridSize;
  const length = yCount * gridSize;
  const margin = drawerMarginOf(drawer.params);
  const halfW = width / 2 + margin.x;
  const halfL = length / 2 + margin.y;
  const offset = Math.max(12, 0.06 * Math.max(width, length));
  const tick = offset * 0.35;
  const z = ORGANIZER_FLOOR;

  const lines = useMemo(() => {
    const yLine = -length / 2 - margin.y - offset;
    const xLine = -width / 2 - margin.x - offset;
    return linesGeometry([
      // X: along the front edge
      [-width / 2, yLine, z, width / 2, yLine, z],
      [-width / 2, yLine - tick, z, -width / 2, yLine + tick, z],
      [width / 2, yLine - tick, z, width / 2, yLine + tick, z],
      // Y: along the left edge
      [xLine, -length / 2, z, xLine, length / 2, z],
      [xLine - tick, -length / 2, z, xLine + tick, -length / 2, z],
      [xLine - tick, length / 2, z, xLine + tick, length / 2, z],
    ]);
  }, [length, margin.x, margin.y, offset, tick, width, z]);

  const hasDrawer = (drawerWidth ?? 0) > 0 && (drawerLength ?? 0) > 0;

  return (
    <group scale={[POINT_SCALE_THREEJS, POINT_SCALE_THREEJS, POINT_SCALE_THREEJS]}>
      <lineSegments geometry={lines} raycast={() => null}>
        <lineBasicMaterial color={theme.viewEdge} />
      </lineSegments>
      <Html
        position={[0, -halfL - offset, z]}
        center
        style={{ pointerEvents: "none" }}
        zIndexRange={[4, 0]}
      >
        <div id="dimension-x" className={labelClass}>
          <b>{xCount}</b> cells along X · {format(width)} mm
        </div>
      </Html>
      <Html
        position={[-halfW - offset, 0, z]}
        center
        style={{ pointerEvents: "none" }}
        zIndexRange={[4, 0]}
      >
        <div id="dimension-y" className={labelClass} style={{ transform: "rotate(-90deg)" }}>
          <b>{yCount}</b> cells along Y · {format(length)} mm
        </div>
      </Html>
      <Html
        position={[halfW + offset * 0.6, 0, z]}
        style={{ pointerEvents: "none", transform: "translateY(-50%)" }}
        zIndexRange={[4, 0]}
      >
        <div id="dimension-info" className={labelClass + " flex flex-col leading-snug"}>
          <span>
            <b>{format(gridSize)} mm</b> grid
          </span>
          <span>
            <b>{format(depth)} mm</b> height
          </span>
          {hasDrawer && (
            <span className="opacity-70">
              Drawer {format(drawerWidth!)} × {format(drawerLength!)} mm
            </span>
          )}
        </div>
      </Html>
    </group>
  );
};

export default DrawerDimensions;
