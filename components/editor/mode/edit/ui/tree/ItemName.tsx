"use client";

import { Dictionary } from "@/app/dictionaries";
import { useEditorContext } from "@/components/editor/EditorContext";
import Item from "@/lib/replicad/model/Item";
import React, { useEffect, useMemo, useState } from "react";
import { useModelDataContext } from "@/components/editor/ModelDataContext";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import ItemType from "@/lib/replicad/model/ItemType";
import { isHollowOrganizer } from "@/lib/replicad/model/item/gridfinity/Gridfinity";
import { textSurfaceOf } from "@/lib/replicad/model/item/TextSurface";
import { placedTextFor } from "@/lib/replicad/model/item/PlacedText";
import { organizerIssuesOf } from "@/lib/replicad/model/item/drawer/DrawerLayout";
import { Tooltip } from "react-tooltip";

type Props = {
  dictionary: Dictionary;
  item: Item;
  onChanged: (value: string) => void;
};

const ItemName = ({ dictionary, item, onChanged }: Props) => {
  const { setInputFieldFocused, selectedId, renamingId, setRenamingId } =
    useEditorContext();

  const { modelData } = useModelDataContext();
  // Text that crosses a pocket edge or depth zone gets a warning mark.
  const spans = useMemo(() => {
    if (item.type == ItemType.Gridfinity) {
      // Stacking and size problems of an organizer.
      const { findParentId, findById } = forModelData(modelData);
      const drawerId = findParentId(item.id);
      const drawer = drawerId ? findById(drawerId) : undefined;
      return drawer?.type == ItemType.Drawer && organizerIssuesOf(drawer as any).some((it) => it.organizerId == item.id);
    }
    if (item.type == ItemType.Contour) {
      // A tool standing above the drawer's top.
      const { findParentId, findById } = forModelData(modelData);
      const organizerId = findParentId(item.id);
      const drawerId = organizerId ? findParentId(organizerId) : undefined;
      const drawer = drawerId ? findById(drawerId) : undefined;
      return drawer?.type == ItemType.Drawer && organizerIssuesOf(drawer as any).some((it) => it.itemId == item.id);
    }
    if (item.type != ItemType.Text) return false;
    const { findParentId, findById } = forModelData(modelData);
    const { organizer, placed } = placedTextFor(item.id, findParentId, findById);
    if (!organizer || !placed || isHollowOrganizer(organizer)) return false;
    return textSurfaceOf(organizer, placed.world as any).spans;
  }, [item, modelData]);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [originalName, setOriginalName] = useState<string>(item.name);

  // The Actions menu's "Rename" asks this row to start editing.
  useEffect(() => {
    if (renamingId == item.id) {
      setOriginalName(item.name);
      setIsEditing(true);
      setRenamingId(undefined);
    }
  }, [renamingId, item.id, item.name, setRenamingId]);

  const handleNameChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newName = event.target.value;
    onChanged(newName);
  };

  useEffect(() => {
    if (isEditing && item.id != selectedId) {
      setIsEditing(false);
      setInputFieldFocused(false);
    }
  }, [isEditing, item, selectedId, setInputFieldFocused]);

  const handleEditClick = () => {
    if (item.id == selectedId) {
      setOriginalName(item.name);
      setIsEditing(true);
    }
  };

  const handleFocus = () => {
    setInputFieldFocused(true);
  };

  const handleBlur = () => {
    setIsEditing(false);
    setInputFieldFocused(false);
  };

  const id = `edit-item-name-${item.id}`;
  return (
    <>
      {isEditing ? (
        <input
          id="item-name-input"
          className="ml-2 mr-auto px-1 border border-black dark:border-white rounded bg-white dark:bg-black text-black dark:text-white min-w-0"
          type="text"
          value={item.name}
          onChange={handleNameChange}
          autoFocus
          name={"model-name"}
          onBlur={handleBlur}
          onFocus={(event) => {
            handleFocus();
            event.target.select();
          }}
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.key == "Enter") {
              (event.target as HTMLInputElement).blur();
            } else if (event.key == "Escape") {
              onChanged(originalName);
              setIsEditing(false);
              setInputFieldFocused(false);
            }
          }}
        />
      ) : (
        <label
          id={id}
          className={
            "flex-grow content-center cursor-pointer hover:bg-gray " +
            (item.id == selectedId ? "dark:text-black " : "")
          }
          onClick={handleEditClick}
        >
          {item.name}
          {spans && (
            <span className="ml-1 text-orange-600" title={
                item.type == ItemType.Text
                  ? "Part of this text is over a different height"
                  : item.type == ItemType.Contour
                  ? "The tool stands above the drawer's top"
                  : "See the warnings in this organizer's panel"
              } data-text-spans="true">
              ⚠
            </span>
          )}
        </label>
      )}

      <Tooltip
        anchorSelect={"#" + id}
        place="top"
        hidden={item.id != selectedId}
      >
        Click to rename
      </Tooltip>
    </>
  );
};

export default ItemName;
