"use client";

import { Dictionary } from "@/app/dictionaries";
import React, { useCallback } from "react";
import CanvasItem from "./CanvasItem";
import Item from "@/lib/replicad/model/Item";
import ItemType from "@/lib/replicad/model/ItemType";
import GroupTransform from "./three/GroupTransform";
import CanvasFloor from "./canvas/CanvasFloor";
import { useEditorContext } from "../../EditorContext";
import { organizerOffsetOf } from "@/lib/replicad/model/item/canvas/CanvasLayout";
import { CanvasParams } from "@/lib/replicad/model/item/canvas/Canvas";
import { POINT_SCALE_THREEJS } from "@/lib/data/Point";

type Props = {
  dictionary: Dictionary;
  items: Item[];
  parents?: Item[];
  canvasParams?: CanvasParams;
  onItemChange: (item: Item) => void;
};

const CanvasItemList = ({
  dictionary,
  items,
  parents,
  canvasParams,
  onItemChange,
}: Props) => {
  const { selectedId } = useEditorContext();
  const getWithParents = useCallback(
    (item: Item) => {
      if (parents) {
        return [...parents, item];
      }
      return [item];
    },
    [parents]
  );

  return (
    <>
      {items.map((item) => {
        if (item.type == ItemType.Canvas) {
          return (
            <group key={item.id}>
              <CanvasFloor
                canvas={item}
                selected={selectedId == item.id}
              ></CanvasFloor>
              <CanvasItemList
                dictionary={dictionary}
                items={item.items}
                onItemChange={onItemChange}
                parents={getWithParents(item)}
                canvasParams={item.params}
              ></CanvasItemList>
            </group>
          );
        }
        if (item.type == ItemType.Gridfinity) {
          // The bin and its contents move together to the organizer's
          // place on the canvas.
          const offset = canvasParams
            ? organizerOffsetOf(canvasParams, item)
            : { x: 0, y: 0, z: 0 };
          return (
            <group
              key={item.id}
              position={[
                offset.x * POINT_SCALE_THREEJS,
                offset.y * POINT_SCALE_THREEJS,
                offset.z * POINT_SCALE_THREEJS,
              ]}
            >
              <CanvasItem
                dictionary={dictionary}
                item={item}
                onItemChange={onItemChange}
              ></CanvasItem>
              <CanvasItemList
                dictionary={dictionary}
                items={item.items ?? []}
                onItemChange={onItemChange}
                parents={getWithParents(item)}
              ></CanvasItemList>
            </group>
          );
        }
        if (item.type == ItemType.Group) {
          return (
            <GroupTransform
              key={item.id}
              group={item}
              onItemChange={onItemChange}
            >
              <CanvasItemList
                dictionary={dictionary}
                items={item.items}
                onItemChange={onItemChange}
                parents={getWithParents(item)}
              ></CanvasItemList>
            </GroupTransform>
          );
        }
        return (
          <CanvasItem
            key={item.id}
            dictionary={dictionary}
            item={item}
            onItemChange={onItemChange}
          ></CanvasItem>
        );
      })}
    </>
  );
};

export default CanvasItemList;
