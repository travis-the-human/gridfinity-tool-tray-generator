"use client";

import { POINT_SCALE_THREEJS } from "@/lib/data/Point";
import Item from "@/lib/replicad/model/Item";
import Canvas, { drawerMarginOf } from "@/lib/replicad/model/item/canvas/Canvas";
import { ORGANIZER_FLOOR } from "@/lib/replicad/model/item/canvas/CanvasLayout";
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { BufferGeometry, DoubleSide, Float32BufferAttribute } from "three";

type Props = {
  canvas: Item & Canvas;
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
// usable depth drawn as an outline. Clicking the floor selects the canvas.
const CanvasFloor = ({ canvas, selected }: Props) => {
  const { invalidate } = useThree();
  const { gridSize, xCount, yCount, depth } = canvas.params;
  const width = xCount * gridSize;
  const length = yCount * gridSize;
  const z = ORGANIZER_FLOOR;

  const margin = drawerMarginOf(canvas.params);
  const drawer = useMemo(() => {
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
      <mesh position={[0, 0, z - 0.05]} userData={{ id: canvas.id }}>
        <planeGeometry args={[width, length]} />
        <meshBasicMaterial
          color={selected ? "#e3f3f7" : "#ffffff"}
          side={DoubleSide}
        />
      </mesh>
      <lineSegments geometry={grid}>
        <lineBasicMaterial color="#8a8a8a" />
      </lineSegments>
      {drawer && (
        <lineSegments geometry={drawer}>
          <lineBasicMaterial color="#a0a0a0" />
        </lineSegments>
      )}
      <lineSegments geometry={outline}>
        <lineBasicMaterial color={selected ? "#DA4167" : "#0D0D0E"} />
      </lineSegments>
    </group>
  );
};

export default CanvasFloor;
