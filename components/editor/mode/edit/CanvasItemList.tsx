"use client";

import { Dictionary } from "@/app/dictionaries";
import React, { useCallback } from "react";
import CanvasItem from "./CanvasItem";
import Item from "@/lib/replicad/model/Item";
import ItemType from "@/lib/replicad/model/ItemType";
import GroupTransform from "./three/GroupTransform";
import CanvasFloor from "./canvas/CanvasFloor";
import { useEditorContext } from "../../EditorContext";
import Canvas from "@/lib/replicad/model/item/canvas/Canvas";
import CanvasDimensions from "./canvas/CanvasDimensions";
import DraggableOrganizer from "./canvas/DraggableOrganizer";
import BaseplatePreview from "./canvas/BaseplatePreview";

type Props = {
  dictionary: Dictionary;
  items: Item[];
  parents?: Item[];
  canvas?: Item & Canvas;
  onItemChange: (item: Item) => void;
};

const CanvasItemList = ({
  dictionary,
  items,
  parents,
  canvas,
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
              <CanvasDimensions canvas={item}></CanvasDimensions>
              <CanvasItemList
                dictionary={dictionary}
                items={item.items}
                onItemChange={onItemChange}
                parents={getWithParents(item)}
                canvas={item}
              ></CanvasItemList>
            </group>
          );
        }
        if (item.type == ItemType.Baseplate) {
          return canvas ? (
            <BaseplatePreview key={item.id} canvas={canvas} baseplate={item} />
          ) : null;
        }
        if (item.type == ItemType.Gridfinity) {
          const content = (
            <>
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
            </>
          );
          // The bin and its contents move together to the organizer's
          // place on the canvas, and can be dragged to another place.
          return canvas ? (
            <DraggableOrganizer key={item.id} canvas={canvas} organizer={item}>
              {content}
            </DraggableOrganizer>
          ) : (
            <group key={item.id}>{content}</group>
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
