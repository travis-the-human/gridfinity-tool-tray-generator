"use client";

import { Dictionary } from "@/app/dictionaries";
import { useEditorContext } from "@/components/editor/EditorContext";
import Item from "@/lib/replicad/model/Item";
import React, { useEffect, useState } from "react";
import { Tooltip } from "react-tooltip";

type Props = {
  dictionary: Dictionary;
  item: Item;
  onChanged: (value: string) => void;
};

const ItemName = ({ dictionary, item, onChanged }: Props) => {
  const { setInputFieldFocused, selectedId, renamingId, setRenamingId } =
    useEditorContext();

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
