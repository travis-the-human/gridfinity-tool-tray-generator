"use client";

import { Dictionary } from "@/app/dictionaries";
import React, { ForwardedRef, forwardRef, ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { useEditorContext } from "../EditorContext";
import EditorMode from "../mode/EditorMode";

import { useThemeColors } from "@/lib/theme/ThemeColors";
import { Object3D, Vector3 } from "three";
import CameraControls from "./CameraControls";

type Props = {
  dictionary: Dictionary;
  children: ReactNode;
};

// The millimetre grid helps when editing contour points; elsewhere the
// drawer floor shows the grid instead.
const SceneGrid = () => {
  const { editorMode } = useEditorContext();
  const theme = useThemeColors();
  if (editorMode != EditorMode.CONTOUR_EDIT) return null;
  return (
    <gridHelper
      args={[100, 200, theme.viewEdge, theme.viewGrid]}
      scale={[0.1, 0.1, 0.1]}
      rotation={[Math.PI / 2, 0, 0]}
    ></gridHelper>
  );
};

const ThreeJsEnvironment = forwardRef(function ThreeJsEnvironment(
  { dictionary, children }: Props,
  ref: ForwardedRef<HTMLCanvasElement>
) {
  Object3D.DEFAULT_UP = new Vector3(0, 0, 1);

  const dpr = Math.min(window.devicePixelRatio, 2);
  const theme = useThemeColors();
  return (
    <>
      <Canvas
        ref={ref}
        dpr={dpr}
        orthographic
        frameloop="demand"
        camera={{ position: [0, 0, 20], zoom: 100, near: 0.00001, fov: 90 }}
        gl={{ preserveDrawingBuffer: true }} // Fix for saving blob from canvas
      >
        <CameraControls></CameraControls>
        {/* Even fill plus a light from above, so a white top face shows as
            white while side walls still shade. Part materials skip tone
            mapping, which would otherwise turn white grey. Intensities are
            in three.js's physical units, where full brightness is π. */}
        <ambientLight intensity={0.55 * Math.PI} />
        <directionalLight position={[4, 6, 10]} intensity={0.75 * Math.PI} />
        <directionalLight position={[-6, -8, 4]} intensity={0.25 * Math.PI} />
        {children}

        <color attach="background" args={[theme.viewBg]} />
        <SceneGrid></SceneGrid>
      </Canvas>
    </>
  );
});

export default ThreeJsEnvironment;
