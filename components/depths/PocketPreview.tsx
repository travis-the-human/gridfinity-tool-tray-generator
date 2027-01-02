"use client";

import { ReplicadMeshData } from "@/lib/replicad/WorkerResult";
import Item from "@/lib/replicad/model/Item";
import Contour from "@/lib/replicad/model/item/contour/Contour";
import { cutoutZoneFrame, ToolZones } from "@/lib/data/contour/ToolZones";
import { POINT_SCALE_THREEJS } from "@/lib/data/Point";
import { Canvas, useThree } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Object3D, Vector3 } from "three";
import ReplicadMesh from "../editor/scene/ReplicadMesh";
import newWorkerInstance from "../editor/ReplicadWorker";
import { useZoneColors } from "./ZoneColors";
import { useThemeColors } from "@/lib/theme/ThemeColors";

type Props = {
  item?: Item & Contour;
  zones: ToolZones;
  onDepthChange: (index: number, depth: number) => void;
};

const boundsOf = (item: Item & Contour) => {
  const points = item.points.flatMap((it) => it.points);
  const xs = points.map((it) => it.x);
  const ys = points.map((it) => it.y);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
};

// Zone middles on the organizer top, in the cutout's frame (mm).
const chipPositionsOf = (item: Item & Contour) => {
  const zones = item.zones;
  const points = item.points.flatMap((it) => it.points);
  if (!zones || zones.lines.length == 0) {
    const b = boundsOf(item);
    return [{ x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 }];
  }
  const frame = cutoutZoneFrame(zones)!;
  const v = { x: -frame.u.y, y: frame.u.x };
  const s = points.map((p) => p.x * frame.u.x + p.y * frame.u.y);
  const t = points.map((p) => p.x * v.x + p.y * v.y);
  const tMid = (Math.min(...t) + Math.max(...t)) / 2;
  const edges = [Math.min(...s), ...frame.positions, Math.max(...s)];
  return zones.depths.map((_, i) => {
    const mid = (edges[i] + edges[i + 1]) / 2;
    return { x: frame.u.x * mid + v.x * tMid, y: frame.u.y * mid + v.y * tMid };
  });
};

const FitCamera = ({ item, flipped }: { item: Item & Contour; flipped: boolean }) => {
  const { camera, size, invalidate } = useThree();
  const fitted = useRef<string>();
  useEffect(() => {
    const b = boundsOf(item);
    const span = Math.max(b.maxX - b.minX, b.maxY - b.minY, 40) * POINT_SCALE_THREEJS;
    const key = `${span.toFixed(2)}-${size.width}-${flipped}`;
    if (fitted.current == key || size.width == 0) return;
    fitted.current = key;
    const direction = flipped ? -1 : 1;
    camera.position.set(-0.55 * span * direction, -1.1 * span, 1.1 * span);
    camera.lookAt(0, 0, 0);
    if ("isOrthographicCamera" in camera) {
      camera.zoom = Math.min(size.width, size.height * 1.6) / (span * 1.35);
      camera.updateProjectionMatrix();
    }
    invalidate();
  }, [camera, item, size, invalidate, flipped]);
  return null;
};

const PocketPreview = ({ item, zones, onDepthChange }: Props) => {
  const zoneColors = useZoneColors();
  const theme = useThemeColors();
  const [model, setModel] = useState<ReplicadMeshData>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const worker = useMemo(() => (typeof window == "undefined" ? undefined : newWorkerInstance()), []);

  useEffect(() => () => worker?.worker.terminate(), [worker]);

  useEffect(() => {
    if (!item || !worker) return;
    let cancelled = false;
    setBusy(true);
    const timer = setTimeout(() => {
      worker.api
        .processPocketPreview(item)
        .then((result) => {
          if (cancelled) return;
          setModel(result.models[0]);
          setError(undefined);
        })
        .catch((e) => !cancelled && setError(String(e?.message ?? e)))
        .finally(() => !cancelled && setBusy(false));
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [item, worker]);

  if (!item) return null;
  Object3D.DEFAULT_UP = new Vector3(0, 0, 1);
  const center = (() => {
    const b = boundsOf(item);
    return { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 };
  })();
  const chips = chipPositionsOf(item);
  const flipped = !!zones.flipped;

  return (
    <div id="pocket-preview" className="view relative w-full h-[22rem]">
      <Canvas orthographic frameloop="demand" camera={{ position: [0, -10, 10], zoom: 100, near: -1000, far: 1000 }}>
        <FitCamera item={item} flipped={flipped}></FitCamera>
        <OrbitControls makeDefault enableDamping={false}></OrbitControls>
        <ambientLight intensity={0.45 * Math.PI}></ambientLight>
        <directionalLight position={[10, -6, 14]} intensity={0.8 * Math.PI} />
        <directionalLight position={[-10, 10, 5]} intensity={0.3 * Math.PI} />
        <group
          rotation={[0, 0, flipped ? Math.PI : 0]}
          position={[0, 0, 0]}
        >
          <group position={[-center.x * POINT_SCALE_THREEJS, -center.y * POINT_SCALE_THREEJS, 0]}>
            {model && (
              <ReplicadMesh faces={model.faces} edges={model.edges} opacity={1} wireframe={false} color={theme.partTop}></ReplicadMesh>
            )}
            {chips.map((chip, index) => (
              <Html
                key={index}
                position={[chip.x * POINT_SCALE_THREEJS, chip.y * POINT_SCALE_THREEJS, 0.02]}
                center
                zIndexRange={[20, 0]}
              >
                <div
                  className="depth-chip flex flex-row items-center gap-1 rounded-full px-1 py-0.5 zone-tag text-xs font-semibold shadow whitespace-nowrap"
                  style={{ background: zoneColors[index % zoneColors.length] }}
                >
                  <button type="button" className="w-5 h-5 rounded-full bg-black/10" onClick={() => onDepthChange(index, zones.depths[index] - 1)}>
                    −
                  </button>
                  <span className="px-1">{zones.depths[index]} mm</span>
                  <button type="button" className="w-5 h-5 rounded-full bg-black/10" onClick={() => onDepthChange(index, zones.depths[index] + 1)}>
                    +
                  </button>
                </div>
              </Html>
            ))}
          </group>
        </group>
      </Canvas>
      <div className="absolute left-2 bottom-2 text-xs opacity-70 pointer-events-none">
        Drag to turn the view · scroll to zoom
      </div>
      {busy && (
        <div id="pocket-preview-busy" className="absolute right-2 top-2 text-xs rounded bg-[rgba(0,0,0,0.6)] text-[#fff] px-2 py-1">
          Updating pocket…
        </div>
      )}
      {error && (
        <div className="absolute inset-x-2 top-2 text-xs rounded bg-red/80 text-page px-2 py-1">
          Could not draw the pocket: {error}
        </div>
      )}
    </div>
  );
};

export default PocketPreview;
