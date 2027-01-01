"use client";

import { POINT_SCALE_THREEJS } from "@/lib/data/Point";
import Item from "@/lib/replicad/model/Item";
import Drawer, { drawerMarginOf } from "@/lib/replicad/model/item/drawer/Drawer";
import { ORGANIZER_FLOOR } from "@/lib/replicad/model/item/drawer/DrawerLayout";
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { BufferGeometry, DoubleSide, Float32BufferAttribute } from "three";
import { useThemeColors } from "@/lib/theme/ThemeColors";

type Props = {
  drawer: Item & Drawer;
  selected: boolean;
};

const linesGeometry = (segments: number[][]) => {
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new Float32BufferAttribute(segments.flat(), 3)
  );
  return geometry;
};

// The drawer: its floor with the grid cells, and the walls up to the
// usable depth drawn as an outline. Clicking the floor selects the drawer.
const DrawerFloor = ({ drawer, selected }: Props) => {
  const theme = useThemeColors();
  const { invalidate } = useThree();
  const { gridSize, xCount, yCount, depth } = drawer.params;
  const width = xCount * gridSize;
  const length = yCount * gridSize;
  const z = ORGANIZER_FLOOR;

  const margin = drawerMarginOf(drawer.params);
  const drawerOutline = useMemo(() => {
    if (margin.x == 0 && margin.y == 0) return undefined;
    const hx = width / 2 + margin.x;
    const hy = length / 2 + margin.y;
    const corners = [
      [-hx, -hy],
      [hx, -hy],
      [hx, hy],
      [-hx, hy],
    ];
    const box: number[][] = [];
    corners.forEach(([x, y], index) => {
      const [nx, ny] = corners[(index + 1) % 4];
      box.push([x, y, z, nx, ny, z]);
    });
    return linesGeometry(box);
  }, [length, margin.x, margin.y, width, z]);

  const { grid, outline } = useMemo(() => {
    const x0 = -width / 2;
    const y0 = -length / 2;
    const cells: number[][] = [];
    for (let i = 1; i < xCount; i++) {
      cells.push([x0 + i * gridSize, y0, z, x0 + i * gridSize, -y0, z]);
    }
    for (let j = 1; j < yCount; j++) {
      cells.push([x0, y0 + j * gridSize, z, -x0, y0 + j * gridSize, z]);
    }
    const corners = [
      [x0, y0],
      [-x0, y0],
      [-x0, -y0],
      [x0, -y0],
    ];
    const box: number[][] = [];
    corners.forEach(([x, y], index) => {
      const [nx, ny] = corners[(index + 1) % 4];
      box.push([x, y, z, nx, ny, z]);
      box.push([x, y, z + depth, nx, ny, z + depth]);
      box.push([x, y, z, x, y, z + depth]);
    });
    return { grid: linesGeometry(cells), outline: linesGeometry(box) };
  }, [width, length, xCount, yCount, gridSize, depth, z]);

  useEffect(() => {
    requestAnimationFrame(() => invalidate());
  }, [grid, outline, selected, invalidate]);


  return (
    <group
      scale={[POINT_SCALE_THREEJS, POINT_SCALE_THREEJS, POINT_SCALE_THREEJS]}
    >
      <mesh position={[0, 0, z - 0.05]} userData={{ id: drawer.id }}>
        <planeGeometry args={[width, length]} />
        <meshBasicMaterial
          color={selected ? theme.partTop : theme.viewFloor}
          side={DoubleSide}
        />
      </mesh>
      <lineSegments geometry={grid}>
        <lineBasicMaterial color={theme.viewGrid} />
      </lineSegments>
      {drawerOutline && (
        <lineSegments geometry={drawerOutline}>
          <lineBasicMaterial color={theme.viewEdge} />
        </lineSegments>
      )}
      <lineSegments geometry={outline}>
        <lineBasicMaterial color={selected ? theme.viewSelected : theme.viewText} />
      </lineSegments>
    </group>
  );
};

export default DrawerFloor;
