"use client";

import { Dictionary } from "@/app/dictionaries";
import React, { useMemo } from "react";
import { useEditorContext } from "../../EditorContext";
import ItemTree from "./ui/tree/ItemTree";
import ParamsEdit from "./params/ParamsEdit";
import ActionButtons from "../../ui/action/ActionButtons";
import { useModelDataContext } from "../../ModelDataContext";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import AddButtonGroup from "./ui/action/add/AddButtonGroup";
import EditContourGroup from "./ui/action/contour/EditContourGroup";
import EditGridfinityGroup from "./ui/action/gridfinity/EditGridfinityGroup";
import Item from "@/lib/replicad/model/Item";
import ItemType, { nameItemTypeOf } from "@/lib/replicad/model/ItemType";
import Canvas from "@/lib/replicad/model/item/canvas/Canvas";
import { organizerIssuesOf } from "@/lib/replicad/model/item/canvas/CanvasLayout";
import getItemTypeIconFor from "./ui/icon/itemType/Icons";

type Props = {
  dictionary: Dictionary;
};

const useSelectedItem = () => {
  const { modelData } = useModelDataContext();
  const { selectedId } = useEditorContext();
  return useMemo(() => {
    if (selectedId) {
      return forModelData(modelData).findById(selectedId);
    }
  }, [modelData, selectedId]);
};

export const EditSidebar = ({ dictionary }: Props) => {
  return <ItemTree dictionary={dictionary}></ItemTree>;
};

export const EditActions = ({ dictionary }: Props) => {
  const selectedItem = useSelectedItem();
  return (
    <ActionButtons dictionary={dictionary}>
      <AddButtonGroup
        dictionary={dictionary}
        selectedItem={selectedItem}
      ></AddButtonGroup>
      <EditGridfinityGroup
        dictionary={dictionary}
        selectedItem={selectedItem}
      ></EditGridfinityGroup>
      <EditContourGroup
        dictionary={dictionary}
        selectedItem={selectedItem}
      ></EditContourGroup>
    </ActionButtons>
  );
};

const typeLabelOf = (item: Item) => {
  switch (item.type) {
    case ItemType.Gridfinity:
      return "Organizer";
    case ItemType.Contour:
      return "Cutout";
    case ItemType.GridfinitySplit:
      return "Split";
    default:
      return nameItemTypeOf(item.type);
  }
};

const CanvasIssues = () => {
  const { modelData } = useModelDataContext();
  const issues = useMemo(() => {
    const canvas = forModelData(modelData).findByType(ItemType.Canvas)[0] as
      | (Item & Canvas)
      | undefined;
    return canvas ? organizerIssuesOf(canvas) : [];
  }, [modelData]);
  if (issues.length == 0) return null;
  return (
    <ul id="canvas-issues" className="text-sm text-red mb-1">
      {issues.map((it, index) => (
        <li key={index}>⚠ {it.message}</li>
      ))}
    </ul>
  );
};

export const EditProperties = ({ dictionary }: Props) => {
  const selectedItem = useSelectedItem();
  if (!selectedItem) {
    return (
      <p className="text-sm opacity-60 px-1">
        Select an item in the tree or the view to edit its properties.
      </p>
    );
  }
  const showsLayout =
    selectedItem.type == ItemType.Canvas ||
    selectedItem.type == ItemType.Gridfinity;
  return (
    <div className="flex flex-col gap-1 px-1">
      <div className="flex flex-row items-center gap-2">
        <span className="size-5">{getItemTypeIconFor(selectedItem.type)}</span>
        <h2>
          {typeLabelOf(selectedItem)}
          <span className="font-normal opacity-60"> · {selectedItem.name}</span>
        </h2>
      </div>
      {showsLayout && <CanvasIssues></CanvasIssues>}
      <div className="editor-properties">
        <ParamsEdit dictionary={dictionary} item={selectedItem}></ParamsEdit>
      </div>
    </div>
  );
};
