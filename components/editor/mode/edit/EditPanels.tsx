"use client";

import { Dictionary } from "@/app/dictionaries";
import React, { useMemo, useState } from "react";
import FieldNote, { PanelNotesSlot } from "@/components/fields/FieldNote";
import { useEditorContext } from "../../EditorContext";
import ItemTree from "./ui/tree/ItemTree";
import ParamsEdit from "./params/ParamsEdit";
import { useModelDataContext } from "../../ModelDataContext";
import { forModelData } from "@/lib/replicad/model/ForModelData";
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

const typeLabelOf = (item: Item) => nameItemTypeOf(item.type);

const DrawerIssues = () => {
  const { drawer } = useActiveDrawer();
  const issues = useMemo(
    () => (drawer ? organizerIssuesOf(drawer) : []),
    [drawer]
  );
  if (issues.length == 0) return null;
  return (
    <FieldNote
      kind="error"
      id="drawer-issues"
      title={issues.length == 1 ? "Drawer problem" : `${issues.length} drawer problems`}
    >
      {issues.map((it, index) => (
        <p key={index}>{it.message}</p>
      ))}
    </FieldNote>
  );
};

export const EditProperties = ({ dictionary }: Props) => {
  const selected = useSelectedItem();
  const [notesSlot, setNotesSlot] = useState<HTMLElement | null>(null);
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
        <span ref={setNotesSlot} id="panel-notes" className="field-notes ml-0">
          {showsLayout && <DrawerIssues></DrawerIssues>}
        </span>
      </div>
      <div className="editor-properties">
        <PanelNotesSlot value={notesSlot}>
          <ParamsEdit dictionary={dictionary} item={selectedItem}></ParamsEdit>
        </PanelNotesSlot>
      </div>
    </div>
  );
};
