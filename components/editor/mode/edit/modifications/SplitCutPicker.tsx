"use client";

import { POINT_SCALE_THREEJS } from "@/lib/data/Point";
import GridfinityParams from "@/lib/replicad/model/item/gridfinity/GridfinityParams";
import { convertGridfinityHeightUnits, LIP_HEIGHT } from "@/lib/replicad/model/item/gridfinity/Gridfinity";
import { ThreeEvent, useThree } from "@react-three/fiber";
import { useEffect } from "react";
import useSplitCutInteraction from "./useSplitCutInteraction";
import { useThemeColors } from "@/lib/theme/ThemeColors";

type Props = {
  params: GridfinityParams;
};

const BAR_WIDTH = 4;

type Segment = { vertical: boolean; x: number; y: number; middle: boolean };

// Clickable grid-line segments floating just above the organizer, used to
// place split lines directly in the 3D view.
const SplitCutPicker = ({ params }: Props) => {
  const theme = useThemeColors();
  const { invalidate } = useThree();
  const { xSize, ySize, gridSize } = params;
  const { highlight, clearHighlight, toggle, isSelected, isHighlighted } =
    useSplitCutInteraction(xSize, ySize);

  // Cell boundaries, plus lines through the middle of each whole cell, where a
  // split halves the feet and gets foot biscuits.
  const segments: Segment[] = [];
  for (let x = 0.5; x < xSize; x += 0.5) {
    const middle = x % 1 != 0;
    if (middle && x + 0.5 > xSize) continue;
    for (let y = 0; y < Math.ceil(ySize); y++) segments.push({ vertical: true, x, y, middle });
  }
  for (let y = 0.5; y < ySize; y += 0.5) {
    const middle = y % 1 != 0;
    if (middle && y + 0.5 > ySize) continue;
    for (let x = 0; x < Math.ceil(xSize); x++) segments.push({ vertical: false, x, y, middle });
  }

  const top =
    convertGridfinityHeightUnits(params.height) +
    (params.includeLip != false ? LIP_HEIGHT : 0) +
    1.5;
  const x0 = -(xSize * gridSize) / 2;
  const y0 = -(ySize * gridSize) / 2;

  useEffect(() => {
    requestAnimationFrame(() => invalidate());
  });

  const stop = (handler: () => void) => (event: ThreeEvent<PointerEvent | MouseEvent>) => {
    event.stopPropagation();
    handler();
  };

  return (
    <group scale={[POINT_SCALE_THREEJS, POINT_SCALE_THREEJS, POINT_SCALE_THREEJS]}>
      {segments.map(({ vertical, x, y, middle }) => {
        const length = vertical
          ? Math.min(1, ySize - y) * gridSize
          : Math.min(1, xSize - x) * gridSize;
        const position: [number, number, number] = vertical
          ? [x0 + x * gridSize, y0 + y * gridSize + length / 2, top]
          : [x0 + x * gridSize + length / 2, y0 + y * gridSize, top];
        const size: [number, number, number] = vertical
          ? [middle ? BAR_WIDTH * 0.75 : BAR_WIDTH, length * 0.94, 1]
          : [length * 0.94, middle ? BAR_WIDTH * 0.75 : BAR_WIDTH, 1];
        const color = isHighlighted(vertical, x, y)
          ? theme.warning
          : isSelected(vertical, x, y)
            ? theme.viewSelected
            : middle
              ? theme.ok
              : theme.viewEdge;
        return (
          <mesh
            key={`${vertical ? "v" : "h"}-${x}-${y}`}
            position={position}
            onPointerOver={stop(() => highlight(vertical, x, y))}
            onPointerOut={stop(clearHighlight)}
            onClick={stop(() => toggle(vertical, x, y))}
          >
            <boxGeometry args={size} />
            <meshBasicMaterial color={color} transparent opacity={0.9} />
          </mesh>
        );
      })}
    </group>
  );
};

export default SplitCutPicker;
