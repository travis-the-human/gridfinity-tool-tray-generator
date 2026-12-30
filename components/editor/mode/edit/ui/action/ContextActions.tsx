"use client";

import { Dictionary } from "@/app/dictionaries";
import React, { useEffect, useState } from "react";
import ActionGroup from "@/components/editor/ui/action/ActionGroup";
import ActionButton from "@/components/editor/ui/action/ActionButton";
import Item from "@/lib/replicad/model/Item";
import ItemType, { nameItemTypeOf } from "@/lib/replicad/model/ItemType";
import Drawer from "@/lib/replicad/model/item/drawer/Drawer";
import Gridfinity from "@/lib/replicad/model/item/gridfinity/Gridfinity";
import Contour from "@/lib/replicad/model/item/contour/Contour";
import {
  baseplateItemOf,
  defaultBaseplateParams,
} from "@/lib/replicad/model/item/baseplate/Baseplate";
import { loadBed } from "../../params/gridfinity/PrinterBedSplit";
import { movedOrganizerCell, withOrganizerMoved } from "@/lib/replicad/model/item/drawer/DrawerLayout";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import { useModelDataContext } from "@/components/editor/ModelDataContext";
import { useEditorContext } from "@/components/editor/EditorContext";
import { drawerOfItem, useActiveDrawer } from "@/components/editor/ActiveDrawer";
import EditorHistoryType from "@/components/editor/history/EditorHistoryType";
import { PROJECT_ROW_ID } from "../tree/ProjectRow";
import ColorSwatches from "@/components/fields/ColorSwatches";
import { DEFAULT_PART_COLOR } from "@/lib/data/FilamentColors";
import getItemTypeIconFor from "../icon/itemType/Icons";
import { TRASH_CAN_SVG } from "../icon/GlobalIcons";
import AddOrganizer from "./add/AddOrganizer";
import AddContour from "./add/AddContour";
import AddPrimitive from "./add/AddPrimitive";
import AddGroup from "./add/AddGroup";
import AddText from "./add/AddText";
import { holdsText } from "@/lib/replicad/model/Children";
import SplitGridfinityBox from "./gridfinity/SplitGridfinityBox";
import CreatePocket from "./CreatePocket";
import CenterInPocket from "./CenterInPocket";
import { isHollowOrganizer } from "@/lib/replicad/model/item/gridfinity/Gridfinity";
import EditContour from "./contour/EditContour";
import SplitContour from "./contour/SplitContour";
import CreateContourShell from "./contour/CreateContourShell";
import FingerHolesAction from "./contour/FingerHolesAction";
import StraightenContour from "./contour/StraightenContour";
import CutoutPlacementActions from "./contour/CutoutPlacementActions";

type Props = {
  dictionary: Dictionary;
  item?: Item;
};

const arrow = (d: string) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d={d} />
  </svg>
);
const ARROWS = {
  left: arrow("M15.75 19.5 8.25 12l7.5-7.5"),
  right: arrow("m8.25 4.5 7.5 7.5-7.5 7.5"),
  up: arrow("m4.5 15.75 7.5-7.5 7.5 7.5"),
  down: arrow("m19.5 8.25-7.5 7.5-7.5-7.5"),
};
const COPY_ICON = arrow(
  "M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75m9 10.5h3.375c.621 0 1.125-.504 1.125-1.125V4.875c0-.621-.504-1.125-1.125-1.125h-9.75A1.125 1.125 0 0 0 8.25 4.875v1.5"
);

// Duplicate and delete for the selected item.
const EXPORT_ICON = (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
  </svg>
);

const RENAME_ICON = (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Z" />
  </svg>
);

const ItemActions = ({ dictionary, item, label }: Props & { label: string }) => {
  const { modelData, setModelData } = useModelDataContext();
  const { setSelectedId, withHotkey, setRenamingId, setExportRequest } = useEditorContext();
  if (!item) return null;
  const canRename = ![ItemType.GridfinitySplit].includes(item.type);
  const canExport = [ItemType.Drawer, ItemType.Gridfinity, ItemType.Baseplate, ItemType.Contour].includes(item.type);
  const canDuplicate = ![ItemType.GridfinitySplit, ItemType.ContourShell, ItemType.Baseplate].includes(item.type);
  const duplicate = () => {
    let id: string | undefined;
    const data = forModelData(modelData).duplicateItem(item, (it) => (id = it.id));
    setModelData(data, EditorHistoryType.OBJ_ADDED, id);
    setSelectedId(id);
  };
  const remove = () => {
    const parent = drawerOfItem(modelData, item.id);
    setModelData(
      forModelData(modelData).deleteById(item.id),
      EditorHistoryType.OBJ_DELETED,
      item.id
    );
    // Deleting something inside a drawer selects that drawer.
    setSelectedId(parent && parent.id != item.id ? parent.id : undefined);
  };
  return (
    <>
      {canRename && (
        <ActionButton
          dictionary={dictionary}
          id="rename-selected-action"
          onClick={() => setRenamingId(item.id)}
          icon={RENAME_ICON}
          label="Rename"
          {...withHotkey("F2")}
          tooltip={`Rename this ${label.toLowerCase()} (F2)`}
        />
      )}
      {canDuplicate && (
        <ActionButton
          dictionary={dictionary}
          id="duplicate-selected-action"
          onClick={duplicate}
          icon={COPY_ICON}
          label="Duplicate"
          tooltip={`Copy this ${label.toLowerCase()}`}
        />
      )}
      {canExport && (
        <ActionButton
          dictionary={dictionary}
          id="export-selected-action"
          onClick={() => setExportRequest({ itemId: item.id })}
          icon={EXPORT_ICON}
          label="Export…"
          tooltip={
            item.type == ItemType.Contour
              ? "Export the organizer holding this tool pocket (STL or STEP)"
              : `Export this ${label.toLowerCase()} and everything in it (STL or STEP)`
          }
        />
      )}
      <ActionButton
        dictionary={dictionary}
        id="delete-selected-action"
        onClick={remove}
        icon={TRASH_CAN_SVG}
        label="Delete"
        className="text-red"
        // The Delete key never removes a whole drawer.
        {...(item.type == ItemType.Drawer ? {} : withHotkey("Delete"))}
        tooltip={`Delete this ${label.toLowerCase()} (undo with Ctrl + Z)`}
      />
    </>
  );
};

const DrawerActions = ({ dictionary, drawer }: Props & { drawer: Item & Drawer }) => {
  const { modelData, setModelData } = useModelDataContext();
  const { setSelectedId, setNewDrawerDialogOpen } = useEditorContext();
  const hasBaseplate = drawer.items.some((it) => it.type == ItemType.Baseplate);
  const addBaseplate = () => {
    // Starts with the printer bed last used for splitting organizers.
    const baseplate = baseplateItemOf({ ...defaultBaseplateParams(), bed: loadBed() });
    setModelData(
      forModelData(modelData).addItem(baseplate, drawer.id),
      EditorHistoryType.OBJ_ADDED,
      baseplate.id
    );
    setSelectedId(baseplate.id);
  };
  return (
    <>
      <ActionGroup dictionary={dictionary} name="Drawer">
        <AddOrganizer dictionary={dictionary} drawer={drawer}></AddOrganizer>
        <AddOrganizer dictionary={dictionary} drawer={drawer} empty></AddOrganizer>
        <ActionButton
          dictionary={dictionary}
          id="add-baseplate-button"
          onClick={addBaseplate}
          icon={getItemTypeIconFor(ItemType.Baseplate)}
          label="Add baseplate"
          tooltip={hasBaseplate ? "This drawer already has a baseplate" : "Add a Gridfinity baseplate covering the whole drawer"}
          disabled={hasBaseplate}
        />
        <ItemActions dictionary={dictionary} item={drawer} label="Drawer" />
      </ActionGroup>
      <span className="text-xs opacity-60 px-1">Drag organizers in the view to move them.</span>
    </>
  );
};

const OrganizerActions = ({ dictionary, organizer }: Props & { organizer: Item & Gridfinity }) => {
  const { modelData, setModelData } = useModelDataContext();
  const { withHotkey } = useEditorContext();
  const [blocked, setBlocked] = useState(false);
  const drawer = drawerOfItem(modelData, organizer.id);

  useEffect(() => {
    if (!blocked) return;
    const timeout = setTimeout(() => setBlocked(false), 1500);
    return () => clearTimeout(timeout);
  }, [blocked]);

  const move = (dx: number, dy: number) => () => {
    if (!drawer) return;
    const cell = movedOrganizerCell(drawer, organizer, dx, dy);
    if (!cell) {
      setBlocked(true);
      return;
    }
    // Moving onto another organizer stacks it; off the edge of what's under
    // it, it drops down.
    setModelData(
      forModelData(modelData).updateItem({ ...drawer, items: withOrganizerMoved(drawer, organizer, cell) } as Item),
      EditorHistoryType.OBJ_UPDATED,
      organizer.id
    );
  };
  const hasSplit = (organizer.modifications ?? []).length > 0;
  const moveButton = (id: string, key: string, icon: JSX.Element, dx: number, dy: number, tip: string) => (
    <ActionButton
      dictionary={dictionary}
      id={id}
      onClick={move(dx, dy)}
      icon={icon}
      tooltip={`${tip} one cell (${key.replace("Arrow", "")} arrow key)`}
      {...withHotkey(key)}
    />
  );
  return (
    <>
      <ActionGroup dictionary={dictionary} name="Move (or drag, or arrow keys)">
        <div className="action-row flex flex-row gap-1">
          {moveButton("move-organizer-left", "ArrowLeft", ARROWS.left, -1, 0, "Move left")}
          {moveButton("move-organizer-up", "ArrowUp", ARROWS.up, 0, 1, "Move back")}
          {moveButton("move-organizer-down", "ArrowDown", ARROWS.down, 0, -1, "Move forward")}
          {moveButton("move-organizer-right", "ArrowRight", ARROWS.right, 1, 0, "Move right")}
        </div>
        {blocked && <span id="move-blocked" className="text-xs text-red ml-1">Can&apos;t move off the drawer</span>}
      </ActionGroup>
      <ActionGroup dictionary={dictionary} name="Add">
        <AddContour dictionary={dictionary} selectedItem={organizer}></AddContour>
        <AddText dictionary={dictionary} selectedItem={organizer}></AddText>
        <AddPrimitive dictionary={dictionary} selectedItem={organizer}></AddPrimitive>
        <AddGroup dictionary={dictionary} selectedItem={organizer}></AddGroup>
        {!isHollowOrganizer(organizer) && <CreatePocket dictionary={dictionary} organizer={organizer}></CreatePocket>}
      </ActionGroup>
      <ActionGroup dictionary={dictionary} name="Colour">
        <ColorSwatches
          id="organizer-color-action"
          label=""
          value={organizer.params.color ?? DEFAULT_PART_COLOR}
          onChange={(color) =>
            setModelData(
              forModelData(modelData).updateItem({ ...organizer, params: { ...organizer.params, color } }),
              EditorHistoryType.OBJ_UPDATED,
              organizer.id
            )
          }
        ></ColorSwatches>
      </ActionGroup>
      <ActionGroup dictionary={dictionary} name={nameItemTypeOf(ItemType.Gridfinity)}>
        {!hasSplit && <SplitGridfinityBox dictionary={dictionary} item={organizer}></SplitGridfinityBox>}
        <ItemActions dictionary={dictionary} item={organizer} label="Organizer" />
      </ActionGroup>
    </>
  );
};

const ContourActions = ({ dictionary, contour }: Props & { contour: Item & Contour }) => {
  const canAddShell = !contour.modifications || contour.modifications.length == 0;
  return (
    <>
    <ActionGroup dictionary={dictionary} name="Position">
      <CutoutPlacementActions dictionary={dictionary} item={contour} />
    </ActionGroup>
    <ActionGroup dictionary={dictionary} name="Add">
      <AddText dictionary={dictionary} selectedItem={contour}></AddText>
    </ActionGroup>
    <ActionGroup dictionary={dictionary} name={nameItemTypeOf(ItemType.Contour)}>
      <EditContour dictionary={dictionary}></EditContour>
      {canAddShell && <FingerHolesAction dictionary={dictionary} item={contour} />}
      <StraightenContour dictionary={dictionary} item={contour} />
      <SplitContour dictionary={dictionary}></SplitContour>
      {canAddShell && <CreateContourShell dictionary={dictionary} item={contour}></CreateContourShell>}
      <ItemActions dictionary={dictionary} item={contour} label="Tool Pocket" />
    </ActionGroup>
    </>
  );
};

// Actions for a tool pocket's finger pockets row: place/edit them, or remove them.
const FingerPocketsActions = ({ dictionary, row }: { dictionary: Dictionary; row: Item }) => {
  const { modelData, setModelData } = useModelDataContext();
  const { setSelectedId } = useEditorContext();
  const contour = forModelData(modelData).findById((row as any).contourId) as (Item & Contour) | undefined;
  if (!contour) return null;
  return (
    <ActionGroup dictionary={dictionary} name={nameItemTypeOf(ItemType.FingerHoles)}>
      <FingerHolesAction dictionary={dictionary} item={contour} />
      <ActionButton
        dictionary={dictionary}
        id="remove-finger-pockets-action"
        onClick={() => {
          setModelData(
            forModelData(modelData).updateItem({ ...contour, cutout: { ...contour.cutout!, fingerHoles: [] } } as Item),
            EditorHistoryType.OBJ_UPDATED,
            contour.id
          );
          setSelectedId(contour.id);
        }}
        label="Remove finger pockets"
        tooltip="Remove all finger pockets of this tool pocket"
      />
    </ActionGroup>
  );
};

const NAMES: { [key: string]: string } = Object.fromEntries(
  Object.values(ItemType).map((type) => [type, nameItemTypeOf(type as ItemType)])
);

const BaseplateColorAction = ({ item }: { item: Item }) => {
  const { modelData, setModelData } = useModelDataContext();
  const params = (item as any).params ?? {};
  return (
    <ColorSwatches
      id="baseplate-color-action"
      label="Colour"
      value={params.color ?? DEFAULT_PART_COLOR}
      onChange={(color) =>
        setModelData(
          forModelData(modelData).updateItem({ ...item, params: { ...params, color } } as Item),
          EditorHistoryType.OBJ_UPDATED,
          item.id
        )
      }
    ></ColorSwatches>
  );
};

// The action bar under the view: only what applies to the selected item
// (or to the drawer on screen when nothing is selected).
const ContextActions = ({ dictionary, item, project }: Props & { project?: boolean }) => {
  const { drawer } = useActiveDrawer();
  const { setNewDrawerDialogOpen, setRenamingId, setExportRequest } = useEditorContext();
  const target = item ?? drawer;
  if (project) {
    return (
      <ActionGroup dictionary={dictionary} name="Project">
        <ActionButton
          dictionary={dictionary}
          id="new-drawer-action"
          onClick={() => setNewDrawerDialogOpen(true)}
          icon={getItemTypeIconFor(ItemType.Drawer)}
          label="Add drawer"
          tooltip="Add another drawer or toolbox to this project"
        />
        <ActionButton
          dictionary={dictionary}
          id="rename-project-action"
          onClick={() => setRenamingId(PROJECT_ROW_ID)}
          icon={RENAME_ICON}
          label="Rename"
          tooltip="Rename this project"
        />
        <ActionButton
          dictionary={dictionary}
          id="export-project-action"
          onClick={() => setExportRequest({})}
          icon={EXPORT_ICON}
          label="Export…"
          tooltip="Export everything in the project (STL, STEP or 3MF)"
        />
      </ActionGroup>
    );
  }
  if (!target) {
    return (
      <ActionGroup dictionary={dictionary} name="Project">
        <ActionButton
          dictionary={dictionary}
          id="new-drawer-action"
          onClick={() => setNewDrawerDialogOpen(true)}
          icon={getItemTypeIconFor(ItemType.Drawer)}
          label="Add drawer"
        />
      </ActionGroup>
    );
  }
  switch (target.type) {
    case ItemType.Drawer:
      return <DrawerActions dictionary={dictionary} drawer={target} />;
    case ItemType.Gridfinity:
      return <OrganizerActions dictionary={dictionary} organizer={target} />;
    case ItemType.Contour:
      return <ContourActions dictionary={dictionary} contour={target} />;
    case ItemType.Group:
      return (
        <ActionGroup dictionary={dictionary} name="Group">
          <AddContour dictionary={dictionary} selectedItem={target}></AddContour>
          <AddText dictionary={dictionary} selectedItem={target}></AddText>
          <AddPrimitive dictionary={dictionary} selectedItem={target}></AddPrimitive>
          <ItemActions dictionary={dictionary} item={target} label="Group" />
        </ActionGroup>
      );
    default: {
      if ((target.type as ItemType) == ItemType.FingerHoles) {
        return <FingerPocketsActions dictionary={dictionary} row={target} />;
      }
      const name = NAMES[target.type] ?? "Item";
      return (
        <>
        {holdsText(target) && (
          <ActionGroup dictionary={dictionary} name="Add">
            <AddText dictionary={dictionary} selectedItem={target}></AddText>
          </ActionGroup>
        )}
        {target.type == ItemType.Text && (
          <ActionGroup dictionary={dictionary} name="Center in pocket">
            <CenterInPocket dictionary={dictionary} text={target}></CenterInPocket>
          </ActionGroup>
        )}
        <ActionGroup dictionary={dictionary} name={name}>
          {target.type == ItemType.Baseplate && (
            <>
              <BaseplateColorAction item={target}></BaseplateColorAction>
              <span className="text-xs opacity-60 mr-2">Split options are in the properties below.</span>
            </>
          )}
          <ItemActions dictionary={dictionary} item={target} label={name} />
        </ActionGroup>
        </>
      );
    }
  }
};

export default ContextActions;
