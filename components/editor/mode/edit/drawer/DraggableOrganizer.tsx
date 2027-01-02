"use client";

import React, { ReactNode, useState } from "react";
import { ThreeEvent, useThree } from "@react-three/fiber";
import { DoubleSide, Plane, Vector3 } from "three";
import Item from "@/lib/replicad/model/Item";
import ItemType from "@/lib/replicad/model/ItemType";
import Gridfinity from "@/lib/replicad/model/item/gridfinity/Gridfinity";
import Drawer from "@/lib/replicad/model/item/drawer/Drawer";
import {
  isCellInside,
  withOrganizerMoved,
  organizerOffsetOf,
} from "@/lib/replicad/model/item/drawer/DrawerLayout";
import { POINT_SCALE_THREEJS } from "@/lib/data/Point";
import Point from "@/lib/data/Point";
import { useEditorContext } from "@/components/editor/EditorContext";
import { useModelDataContext } from "@/components/editor/ModelDataContext";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import EditorHistoryType from "@/components/editor/history/EditorHistoryType";
import { useThemeColors } from "@/lib/theme/ThemeColors";

type Organizer = Item & Gridfinity;

type Props = {
  drawer: Item & Drawer;
  organizer: Organizer;
  children: ReactNode;
};

type Drag = {
  pointerId: number;
  start: Vector3;
  startCell: Point;
  cell: Point;
};

const FLOOR_PLANE = new Plane(new Vector3(0, 0, 1), 0);

// When a drag ends, the click that follows must not select whatever lies
// under the pointer (it may be another organizer).
let lastDragEnd = 0;
export const dragJustEnded = () => Date.now() - lastDragEnd < 400;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

// An organizer that can be dragged across the drawer with the mouse. It
// snaps to whole grid cells; a spot that is taken or off the drawer shows
// red and the organizer springs back when released there.
// True when any part of a move handle (PivotControls, tagged with the item's
// id in `TransformControls`) is among the objects under the pointer.
const handleUnderPointer = (event: ThreeEvent<PointerEvent>) =>
  event.intersections.some((hit) => {
    let object: any = hit.object;
    while (object) {
      if (object.userData?.itemId) return true;
      object = object.parent;
    }
    return false;
  });

const DraggableOrganizer = ({ drawer, organizer, children }: Props) => {
  const theme = useThemeColors();
  const { modelData, setModelData } = useModelDataContext();
  const { selectedId, setSelectedId, setDisableCamera } = useEditorContext();
  const { invalidate, gl } = useThree();
  const [drag, setDrag] = useState<Drag>();
  const { gridSize, xCount, yCount } = drawer.params;

  const savedCell = organizer.cell ?? { x: 0, y: 0 };
  const cell = drag?.cell ?? savedCell;
  // Dropping onto other organizers stacks it; only off the drawer is refused.
  const free = isCellInside(drawer, organizer.params, cell);
  const placedDrawer = drag
    ? ({ ...drawer, items: withOrganizerMoved(drawer, organizer, cell) } as Item & Drawer)
    : drawer;
  const offset = organizerOffsetOf(drawer.params, { ...organizer, cell }, placedDrawer);

  const splitPicking =
    forModelData(modelData).findById(selectedId)?.type == ItemType.GridfinitySplit;

  const floorPointOf = (event: ThreeEvent<PointerEvent>) => {
    const point = new Vector3();
    return event.ray.intersectPlane(FLOOR_PLANE, point) ? point : undefined;
  };

  const onPointerDown = (event: ThreeEvent<PointerEvent>) => {
    if (splitPicking || event.button != 0) return;
    // A move handle under the pointer (drawn on top, even where it is behind
    // the bin) takes the press instead.
    if (handleUnderPointer(event)) return;
    // Only the bin itself is a handle; its cutouts keep their own gizmo.
    if (event.object.userData?.id != organizer.id) return;
    const start = floorPointOf(event);
    if (!start) return;
    (event.target as Element).setPointerCapture?.(event.pointerId);
    setDisableCamera(true);
    setDrag({ pointerId: event.pointerId, start, startCell: savedCell, cell: savedCell });
  };

  const onPointerMove = (event: ThreeEvent<PointerEvent>) => {
    if (!drag || event.pointerId != drag.pointerId) return;
    const point = floorPointOf(event);
    if (!point) return;
    const scale = POINT_SCALE_THREEJS * gridSize;
    const next = {
      x: clamp(
        Math.round(drag.startCell.x + (point.x - drag.start.x) / scale),
        0,
        Math.max(0, xCount - organizer.params.xSize)
      ),
      y: clamp(
        Math.round(drag.startCell.y + (point.y - drag.start.y) / scale),
        0,
        Math.max(0, yCount - organizer.params.ySize)
      ),
    };
    if (next.x != drag.cell.x || next.y != drag.cell.y) {
      setDrag({ ...drag, cell: next });
      invalidate();
    }
  };

  const endDrag = (event: ThreeEvent<PointerEvent>) => {
    if (!drag || event.pointerId != drag.pointerId) return;
    (event.target as Element).releasePointerCapture?.(event.pointerId);
    setDisableCamera(false);
    const moved = drag.cell.x != savedCell.x || drag.cell.y != savedCell.y;
    if (moved) {
      lastDragEnd = Date.now();
      if (isCellInside(drawer, organizer.params, drag.cell)) {
        setModelData(
          forModelData(modelData).updateItem({ ...drawer, items: withOrganizerMoved(drawer, organizer, drag.cell) } as Item),
          EditorHistoryType.OBJ_UPDATED,
          organizer.id
        );
      }
      setSelectedId(organizer.id);
    }
    setDrag(undefined);
    invalidate();
  };

  const footprint = drag && (
    <mesh
      position={[
        offset.x * POINT_SCALE_THREEJS,
        offset.y * POINT_SCALE_THREEJS,
        (drawer.params.depth + 1) * POINT_SCALE_THREEJS,
      ]}
      raycast={() => null}
      renderOrder={10}
    >
      <planeGeometry
        args={[
          organizer.params.xSize * gridSize * POINT_SCALE_THREEJS,
          organizer.params.ySize * gridSize * POINT_SCALE_THREEJS,
        ]}
      />
      <meshBasicMaterial
        color={free ? theme.ok : theme.danger}
        transparent
        opacity={0.4}
        side={DoubleSide}
        depthWrite={false}
        depthTest={false}
      />
    </mesh>
  );

  return (
    <>
      {footprint}
      <group
        position={[
          offset.x * POINT_SCALE_THREEJS,
          offset.y * POINT_SCALE_THREEJS,
          offset.z * POINT_SCALE_THREEJS,
        ]}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerOver={(event) => {
          if (!splitPicking && event.object.userData?.id == organizer.id && !handleUnderPointer(event)) {
            gl.domElement.style.cursor = drag ? "grabbing" : "grab";
          }
        }}
        onPointerOut={() => {
          if (!drag) gl.domElement.style.cursor = "";
        }}
      >
        {children}
      </group>
    </>
  );
};

export default DraggableOrganizer;
