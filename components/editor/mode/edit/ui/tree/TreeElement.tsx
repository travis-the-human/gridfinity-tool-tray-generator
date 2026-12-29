"use client";

import { Dictionary } from "@/app/dictionaries";
import { useToggleSelect } from "../../MultiSelect";
import { useEditorContext } from "@/components/editor/EditorContext";
import React, { CSSProperties } from "react";
import ItemName from "./ItemName";
import Item from "@/lib/replicad/model/Item";
import ItemTypeIcon from "../icon/itemType/ItemTypeIcon";
import ItemActionsMenu from "./ItemActionsMenu";

type Props = {
  className?: string;
  dictionary: Dictionary;
  item: Item;
  onItemChanged: (item: Item) => void;
  groupLevel: number;
  index: number;
  collapsible?: boolean;
  collapsed?: boolean;
  onToggle?: () => void;
};

const TreeElement = ({
  dictionary,
  className,
  item,
  onItemChanged,
  groupLevel,
  collapsible,
  collapsed,
  onToggle,
}: Props) => {
  const { selectedId, setSelectedId, selectedIds } = useEditorContext();
  const toggleSelect = useToggleSelect();

  const onSelected = (event?: React.MouseEvent) => {
    if (event && (event.ctrlKey || event.metaKey)) toggleSelect(item.id);
    else setSelectedId(item.id);
  };

  const onNameChanged = (name: string) => {
    const updatedItem: Item = { ...item, name: name };
    onItemChanged(updatedItem);
  };

  const selectedStyle = () => {
    return item.id == selectedId || selectedIds.includes(item.id) ? " bg-gray " : "";
  };

  const groupLevelMargin = () => `${groupLevel * 0.9}rem`;
  const getGroupStyle: CSSProperties = {
    marginLeft: groupLevelMargin(),
  };


  return (
    <li
      className={selectedStyle() + " " + className}
      style={getGroupStyle}
      onClick={onSelected}
    >
      <div className="flex flex-row items-center ml-1 mr-1 py-0.5 text-sm">
        {collapsible ? (
          <button
            type="button"
            className="drawer-toggle size-4 mr-1 flex items-center justify-center rounded border border-current text-xs leading-none"
            aria-label={collapsed ? "Expand" : "Collapse"}
            aria-expanded={!collapsed}
            onClick={(event) => {
              event.stopPropagation();
              onToggle?.();
            }}
          >
            {collapsed ? "+" : "−"}
          </button>
        ) : (
          <div className="size-4 mr-1"></div>
        )}

        <ItemTypeIcon
          className={
            "my-auto mr-1 " +
            (item.id == selectedId
              ? "dark:text-black "
              : "text-black dark:text-white")
          }
          itemType={item.type}
        ></ItemTypeIcon>

        <ItemName
          dictionary={dictionary}
          item={item}
          onChanged={onNameChanged}
        ></ItemName>
        {selectedId == item.id && (
          <ItemActionsMenu dictionary={dictionary} item={item}></ItemActionsMenu>
        )}
      </div>
    </li>
  );
};

export default TreeElement;
