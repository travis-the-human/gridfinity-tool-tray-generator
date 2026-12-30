"use client";

import { Dictionary } from "@/app/dictionaries";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import React, { useMemo, useState } from "react";
import EditorHistoryType from "@/components/editor/history/EditorHistoryType";
import { DragDropContext, Droppable, DropResult } from "@hello-pangea/dnd";
import Item from "@/lib/replicad/model/Item";
import ItemType from "@/lib/replicad/model/ItemType";
import ItemGroup from "@/lib/replicad/model/item/ItemGroup";
import { useModelDataContext } from "@/components/editor/ModelDataContext";
import GroupedItem from "./GroupedItem";
import TreeElementList from "./TreeElementList";
import ModelData from "@/lib/replicad/model/ModelData";
import { childItemsOf, modificationsOf } from "@/lib/replicad/model/Children";
import { textMovedTo } from "@/lib/replicad/model/item/PlacedText";
import ProjectRow from "./ProjectRow";

type Props = {
  dictionary: Dictionary;
};

const NON_DRAGGABLE_TYPES = [
  ItemType.Drawer,
  ItemType.Gridfinity,
  ItemType.GridfinitySplit,
  ItemType.ContourShell,
  ItemType.Baseplate,
];

const isNotDraggable = (item: Item): boolean => {
  return NON_DRAGGABLE_TYPES.includes(item.type);
};

const nonDraggableIdsOf = (modelData: ModelData) => {
  const itemIdsWith = (type: ItemType) => {
    return forModelData(modelData)
      .findByType(type)
      .map((it) => it.id);
  };
  return [
    ...itemIdsWith(ItemType.Drawer),
    ...itemIdsWith(ItemType.Gridfinity),
    ...itemIdsWith(ItemType.GridfinitySplit),
    ...itemIdsWith(ItemType.ContourShell),
    ...itemIdsWith(ItemType.Baseplate),
  ];
};

const ItemTree = ({ dictionary }: Props) => {
  const { modelData, setModelData } = useModelDataContext();
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const toggle = (id: string) =>
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const groupedItems = useMemo(() => {
    const result: GroupedItem[] = [];
    const processGroup = (items: Item[], groupLevel: number) => {
      let localIndex = 0;
      items.forEach((item) => {
        const isDrawer = item.type == ItemType.Drawer;
        result.push({
          item: item,
          groupLevel: groupLevel,
          localIndex: localIndex,
          collapsible: isDrawer,
          collapsed: isDrawer && collapsed.has(item.id),
        });
        localIndex += 1;
        if (isDrawer && collapsed.has(item.id)) return;
        const modifications = modificationsOf(item);
        if (modifications) {
          processGroup(modifications, groupLevel + 1);
        }
        const children = childItemsOf(item);
        if (children) {
          processGroup(children, groupLevel + 1);
        }
      });
    };
    // Every drawer, under the project row; each can be collapsed.
    processGroup(modelData.items.filter((it) => it.type == ItemType.Drawer), 1);
    return result;
  }, [modelData, collapsed]);

  const nonDraggableIds: string[] = useMemo(() => {
    return nonDraggableIdsOf(modelData);
  }, [modelData]);

  // Text moves into a tool cutout (and back out to its organizer) keeping
  // its place.
  const moveText = (item: Item, target: Item): boolean => {
    const { findParentId, findById } = forModelData(modelData);
    const parentId = findParentId(item.id);
    const parent = parentId ? findById(parentId) : undefined;
    if (item.type != ItemType.Text) return false;
    if (target.type != ItemType.Contour && !(target.type == ItemType.Gridfinity && parent?.type == ItemType.Contour)) {
      return false;
    }
    const moved = textMovedTo(item, parent, target);
    if (!moved) return false;
    const removed = forModelData(modelData).deleteById(item.id);
    setModelData(forModelData(removed).addItem(moved, target.id), EditorHistoryType.OBJ_REORDER);
    return true;
  };

  const onItemCombine = (sourceId: string, targetId: string) => {
    const { getById, moveToGroup, moveToNewGroup } = forModelData(modelData);
    const item = getById(sourceId);
    const targetItem = getById(targetId);
    if (targetItem.type == ItemType.Drawer) return;
    if (moveText(item, targetItem)) return;
    // Only text goes inside a tool cutout.
    if (targetItem.type == ItemType.Contour && item.type != ItemType.Text) return;
    if (targetItem.type == ItemType.Group || targetItem.type == ItemType.Gridfinity) {
      setModelData(
        moveToGroup(item, targetItem),
        EditorHistoryType.OBJ_REORDER
      );
    } else {
      setModelData(
        moveToNewGroup(item, targetItem),
        EditorHistoryType.GROUP_ADDED
      );
    }
  };

  const onItemDragged = (source: GroupedItem, target: GroupedItem) => {
    const { getById, findParentId, doesItem } = forModelData(modelData);
    const { item: sourceItem } = source;
    const { item: targetItem } = target;

    if (isNotDraggable(sourceItem) || isNotDraggable(targetItem)) {
      return;
    }
    const parentId = findParentId(targetItem.id);
    // Only organizers live directly on the drawer.
    if (parentId && getById(parentId).type == ItemType.Drawer) {
      return;
    }
    const targetParent = parentId ? getById(parentId) : undefined;
    const sourceParentId = findParentId(sourceItem.id);
    const sourceParent = sourceParentId ? getById(sourceParentId) : undefined;
    // Only text sits inside a tool cutout; moving text in or out keeps its place.
    if (targetParent?.type == ItemType.Contour && sourceItem.type != ItemType.Text) return;
    if (
      sourceItem.type == ItemType.Text &&
      targetParent &&
      sourceParentId != parentId &&
      (targetParent.type == ItemType.Contour || sourceParent?.type == ItemType.Contour)
    ) {
      moveText(sourceItem, targetParent);
      return;
    }

    let updatedData: ModelData;
    if (doesItem(sourceItem.id).haveSameParentsAs(targetItem.id)) {
      updatedData = forModelData(modelData).reorderItems(
        source.localIndex,
        target.localIndex,
        parentId
      );
    } else {
      if (parentId) {
        const group = getById(parentId);
        const lastElementIndex = (childItemsOf(group) ?? []).length;
        updatedData = forModelData(modelData)
          .useChaining()
          .moveToGroup(sourceItem, group)
          .reorderItems(lastElementIndex, target.localIndex, group.id)
          .getData();
      } else {
        return;
      }
    }
    setModelData(updatedData, EditorHistoryType.OBJ_REORDER);
  };

  const isModifyingNonDraggableItems = (result: DropResult) => {
    const sourceIndex = result.source.index;
    const { item: sourceItem } = groupedItems[sourceIndex];

    if (isNotDraggable(sourceItem)) {
      return true;
    }
    if (result.destination) {
      const destinationIndex = result.destination?.index
        ? result.destination?.index
        : 0;
      const { item: destinationItem } = groupedItems[destinationIndex];
      return isNotDraggable(destinationItem);
    } else {
      return false;
    }
  };

  const onDragEnd = (result: DropResult) => {
    if (isModifyingNonDraggableItems(result)) {
      return;
    }
    if (result.combine) {
      if (nonDraggableIds.includes(result.combine.draggableId)) {
        return;
      }
      onItemCombine(result.draggableId, result.combine.draggableId);
      return;
    }

    if (
      !result.destination ||
      result.destination.index === result.source.index
    ) {
      return;
    }

    onItemDragged(
      groupedItems[result.source.index],
      groupedItems[result.destination.index]
    );
  };

  return (
    <>
      <div className="w-full h-full overflow-y-auto">
        <ProjectRow dictionary={dictionary}></ProjectRow>
        <DragDropContext onDragEnd={onDragEnd}>
          <Droppable droppableId="item-tree" isCombineEnabled={true}>
            {(provided, snapshot) => (
              <ul ref={provided.innerRef} className="">
                <TreeElementList
                  dictionary={dictionary}
                  groupedItems={groupedItems}
                  onToggle={toggle}
                ></TreeElementList>
                {provided.placeholder}
              </ul>
            )}
          </Droppable>
        </DragDropContext>
      </div>
    </>
  );
};

export default ItemTree;
