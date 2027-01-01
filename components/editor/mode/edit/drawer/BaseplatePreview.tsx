"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ThreeEvent, useThree } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { BufferGeometry, Float32BufferAttribute } from "three";
import Item from "@/lib/replicad/model/Item";
import Drawer from "@/lib/replicad/model/item/drawer/Drawer";
import Baseplate, {
  BaseplateSplitMode,
} from "@/lib/replicad/model/item/baseplate/Baseplate";
import { baseplateLayoutOf } from "@/lib/replicad/model/item/baseplate/BaseplateLayout";
import { ORGANIZER_FLOOR } from "@/lib/replicad/model/item/drawer/DrawerLayout";
import { BASEPLATE_HEIGHT } from "@/lib/replicad/draw/Baseplate";
import { POINT_SCALE_THREEJS } from "@/lib/data/Point";
import { useEditorContext } from "@/components/editor/EditorContext";
import { useModelDataContext } from "@/components/editor/ModelDataContext";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import EditorHistoryType from "@/components/editor/history/EditorHistoryType";
import { useThemeColors } from "@/lib/theme/ThemeColors";

type Props = {
  drawer: Item & Drawer;
  baseplate: Item & Baseplate;
};

const linesGeometry = (segments: number[][]) => {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(segments.flat(), 3));
  return geometry;
};

type HoverLine = { vertical: boolean; index: number };

// Light stand-in for the baseplate while editing: one slab per printed
// piece with the cell grid on top. The real plate is built on Render.
// With manual splitting, hovering a grid line previews a cut and clicking
// adds or removes it.
const BaseplatePreview = ({ drawer, baseplate }: Props) => {
  const theme = useThemeColors();
  const { modelData, setModelData } = useModelDataContext();
  const { selectedId } = useEditorContext();
  const { invalidate } = useThree();
  const [hover, setHover] = useState<HoverLine>();
  const selected = selectedId == baseplate.id;
  const { gridSize, xCount, yCount } = drawer.params;
  const layout = useMemo(
    () => baseplateLayoutOf(drawer.params, baseplate.params),
    [drawer.params, baseplate.params]
  );
  const manual = selected && baseplate.params.splitMode == BaseplateSplitMode.MANUAL;
  const x0 = (-xCount * gridSize) / 2;
  const y0 = (-yCount * gridSize) / 2;
  const top = ORGANIZER_FLOOR + BASEPLATE_HEIGHT;

  const gridLines = useMemo(() => {
    const z = top + 0.05;
    const segments: number[][] = [];
    for (let i = 1; i < xCount; i++) {
      segments.push([x0 + i * gridSize, y0, z, x0 + i * gridSize, -y0, z]);
    }
    for (let j = 1; j < yCount; j++) {
      segments.push([x0, y0 + j * gridSize, z, -x0, y0 + j * gridSize, z]);
    }
    return linesGeometry(segments);
  }, [gridSize, top, x0, xCount, y0, yCount]);

  const cutLines = useMemo(() => {
    const z = top + 0.1;
    const segments: number[][] = [];
    layout.xBounds.slice(1, -1).forEach((i) =>
      segments.push([x0 + i * gridSize, y0 - layout.margin.y, z, x0 + i * gridSize, -y0 + layout.margin.y, z])
    );
    layout.yBounds.slice(1, -1).forEach((j) =>
      segments.push([x0 - layout.margin.x, y0 + j * gridSize, z, -x0 + layout.margin.x, y0 + j * gridSize, z])
    );
    return linesGeometry(segments);
  }, [gridSize, layout, top, x0, y0]);

  const hoverLine = useMemo(() => {
    if (!hover) return undefined;
    const z = top + 0.15;
    const p = hover.index * gridSize;
    return linesGeometry([
      hover.vertical
        ? [x0 + p, y0 - layout.margin.y, z, x0 + p, -y0 + layout.margin.y, z]
        : [x0 - layout.margin.x, y0 + p, z, -x0 + layout.margin.x, y0 + p, z],
    ]);
  }, [gridSize, hover, layout.margin, top, x0, y0]);

  useEffect(() => {
    requestAnimationFrame(() => invalidate());
  }, [layout, selected, hover, invalidate]);

  const lineAt = (event: ThreeEvent<PointerEvent | MouseEvent>): HoverLine | undefined => {
    const x = event.point.x / POINT_SCALE_THREEJS;
    const y = event.point.y / POINT_SCALE_THREEJS;
    const fx = (x - x0) / gridSize;
    const fy = (y - y0) / gridSize;
    const ix = Math.round(fx);
    const iy = Math.round(fy);
    const dx = Math.abs(fx - ix);
    const dy = Math.abs(fy - iy);
    const vertical = ix > 0 && ix < xCount && dx < 0.3;
    const horizontal = iy > 0 && iy < yCount && dy < 0.3;
    if (vertical && (!horizontal || dx <= dy)) return { vertical: true, index: ix };
    if (horizontal) return { vertical: false, index: iy };
  };

  const toggleCut = (line: HoverLine) => {
    const key = line.vertical ? "cutsX" : "cutsY";
    const current = baseplate.params[key];
    const cuts = current.includes(line.index)
      ? current.filter((it) => it != line.index)
      : [...current, line.index].sort((a, b) => a - b);
    setModelData(
      forModelData(modelData).updateItem({
        ...baseplate,
        params: { ...baseplate.params, [key]: cuts },
      }),
      EditorHistoryType.OBJ_UPDATED,
      baseplate.id
    );
  };

  const gap = 0.6; // visual gap between pieces, mm
  // The filled margin outside the grid, drawn darker than the cells.
  const marginStrips = useMemo(() => {
    const { x: mx, y: my } = layout.margin;
    const strips: { x: number; y: number; w: number; h: number }[] = [];
    const w = xCount * gridSize;
    const l = yCount * gridSize;
    if (mx > 0.05) {
      strips.push({ x: -w / 2 - mx / 2, y: 0, w: mx, h: l + 2 * my });
      strips.push({ x: w / 2 + mx / 2, y: 0, w: mx, h: l + 2 * my });
    }
    if (my > 0.05) {
      strips.push({ x: 0, y: -l / 2 - my / 2, w, h: my });
      strips.push({ x: 0, y: l / 2 + my / 2, w, h: my });
    }
    return strips;
  }, [gridSize, layout.margin, xCount, yCount]);
  const s = POINT_SCALE_THREEJS;

  return (
    <group scale={[s, s, s]}>
      {layout.pieces.map((piece) => {
        const width = piece.widthMm - gap;
        const depth = piece.depthMm - gap;
        const cx = (piece.minX + piece.maxX) / 2;
        const cy = (piece.minY + piece.maxY) / 2;
        return (
          <group key={piece.index}>
            <mesh
              position={[cx, cy, ORGANIZER_FLOOR + BASEPLATE_HEIGHT / 2]}
              userData={{ id: baseplate.id }}
            >
              <boxGeometry args={[width, depth, BASEPLATE_HEIGHT]} />
              <meshBasicMaterial
                color={!piece.fits && selected ? "#f2b8c6" : selected ? "#cfe8ef" : "#e4e4e4"}
              />
            </mesh>
            {selected && (
              <Html
                position={[cx, cy, top + 1]}
                center
                style={{ pointerEvents: "none" }}
                zIndexRange={[5, 0]}
              >
                <div
                  className={
                    "baseplate-piece-label px-1 rounded text-[11px] leading-tight whitespace-nowrap " +
                    (piece.fits ? "bg-white/85 text-black" : "bg-red text-white")
                  }
                >
                  #{piece.index + 1} · {piece.widthMm.toFixed(0)}×{piece.depthMm.toFixed(0)} mm
                </div>
              </Html>
            )}
          </group>
        );
      })}
      {marginStrips.map((strip, index) => (
        <mesh key={`margin-${index}`} position={[strip.x, strip.y, top + 0.02]} raycast={() => null}>
          <planeGeometry args={[strip.w, strip.h]} />
          <meshBasicMaterial color={selected ? theme.partDark : theme.partSide} />
        </mesh>
      ))}
      <lineSegments geometry={gridLines} raycast={() => null}>
        <lineBasicMaterial color={theme.viewEdge} />
      </lineSegments>
      <lineSegments geometry={cutLines} raycast={() => null}>
        <lineBasicMaterial color={theme.viewSelected} linewidth={2} />
      </lineSegments>
      {hoverLine && (
        <lineSegments geometry={hoverLine} raycast={() => null}>
          <lineBasicMaterial color={theme.warning} />
        </lineSegments>
      )}
      {manual && (
        <mesh
          position={[0, 0, top + 0.3]}
          userData={{ id: baseplate.id }}
          onPointerMove={(event) => {
            const line = lineAt(event);
            if (line?.vertical != hover?.vertical || line?.index != hover?.index) setHover(line);
          }}
          onPointerOut={() => setHover(undefined)}
          onClick={(event) => {
            event.stopPropagation();
            const line = lineAt(event);
            if (line) toggleCut(line);
          }}
        >
          <planeGeometry args={[xCount * gridSize, yCount * gridSize]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
};

export default BaseplatePreview;
