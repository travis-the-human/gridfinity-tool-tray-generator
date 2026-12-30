"use client";

import { Dictionary } from "@/app/dictionaries";
import React, { useCallback } from "react";
import CanvasItem from "./CanvasItem";
import Item from "@/lib/replicad/model/Item";
import ItemType from "@/lib/replicad/model/ItemType";
import GroupTransform from "./three/GroupTransform";
import DrawerFloor from "./drawer/DrawerFloor";
import { useEditorContext } from "../../EditorContext";
import Drawer from "@/lib/replicad/model/item/drawer/Drawer";
import DrawerDimensions from "./drawer/DrawerDimensions";
import DraggableOrganizer from "./drawer/DraggableOrganizer";
import BaseplatePreview from "./drawer/BaseplatePreview";

type Props = {
  dictionary: Dictionary;
  items: Item[];
  parents?: Item[];
  drawer?: Item & Drawer;
  onItemChange: (item: Item) => void;
};

const CanvasItemList = ({
  dictionary,
  items,
  parents,
  drawer,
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
        if (item.type == ItemType.Drawer) {
          return (
            <group key={item.id}>
              <DrawerFloor
                drawer={item}
                selected={selectedId == item.id}
              ></DrawerFloor>
              <DrawerDimensions drawer={item}></DrawerDimensions>
              <CanvasItemList
                dictionary={dictionary}
                items={item.items}
                onItemChange={onItemChange}
                parents={getWithParents(item)}
                drawer={item}
              ></CanvasItemList>
            </group>
          );
        }
        if (item.type == ItemType.Baseplate) {
          return drawer ? (
            <BaseplatePreview key={item.id} drawer={drawer} baseplate={item} />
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
          // place on the drawer, and can be dragged to another place.
          return drawer ? (
            <DraggableOrganizer key={item.id} drawer={drawer} organizer={item}>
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
        const inside =
          item.type == ItemType.Contour || item.type == ItemType.Primitive
            ? ((item as any).items as Item[] | undefined)
            : undefined;
        return (
          <CanvasItem
            key={item.id}
            dictionary={dictionary}
            item={item}
            onItemChange={onItemChange}
          >
            {inside && inside.length > 0 && (
              <CanvasItemList
                dictionary={dictionary}
                items={inside}
                onItemChange={onItemChange}
                parents={getWithParents(item)}
              ></CanvasItemList>
            )}
          </CanvasItem>
        );
      })}
    </>
  );
};

export default CanvasItemList;
