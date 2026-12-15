"use client";

import { Dictionary } from "@/app/dictionaries";
import React, { useMemo } from "react";
import { useEditorContext } from "../../EditorContext";
import ItemTree from "./ui/tree/ItemTree";
import ParamsEdit from "./params/ParamsEdit";
import ActionButtons from "../../ui/action/ActionButtons";
import { useModelDataContext } from "../../ModelDataContext";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import ContextActions from "./ui/action/ContextActions";
import { useActiveDrawer } from "../../ActiveDrawer";
import Item from "@/lib/replicad/model/Item";
import ItemType, { nameItemTypeOf } from "@/lib/replicad/model/ItemType";
import Drawer from "@/lib/replicad/model/item/drawer/Drawer";
import { organizerIssuesOf } from "@/lib/replicad/model/item/drawer/DrawerLayout";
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
      <ContextActions dictionary={dictionary} item={selectedItem}></ContextActions>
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
    case ItemType.Baseplate:
      return "Baseplate";
    default:
      return nameItemTypeOf(item.type);
  }
};

const DrawerIssues = () => {
  const { drawer } = useActiveDrawer();
  const issues = useMemo(
    () => (drawer ? organizerIssuesOf(drawer) : []),
    [drawer]
  );
  if (issues.length == 0) return null;
  return (
    <ul id="drawer-issues" className="text-sm text-red mb-1">
      {issues.map((it, index) => (
        <li key={index}>⚠ {it.message}</li>
      ))}
    </ul>
  );
};

export const EditProperties = ({ dictionary }: Props) => {
  const selected = useSelectedItem();
  const { drawer } = useActiveDrawer();
  // With nothing selected, the drawer on screen is edited.
  const selectedItem = selected ?? drawer;
  if (!selectedItem) {
    return (
      <p className="text-sm opacity-60 px-1">
        Add a drawer to start the project.
      </p>
    );
  }
  const showsLayout =
    selectedItem.type == ItemType.Drawer ||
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
      {showsLayout && <DrawerIssues></DrawerIssues>}
      <div className="editor-properties">
        <ParamsEdit dictionary={dictionary} item={selectedItem}></ParamsEdit>
      </div>
    </div>
  );
};
