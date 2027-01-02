"use client";

import { Dictionary } from "@/app/dictionaries";
import React, { useEffect, useState } from "react";
import { useEditorContext } from "@/components/editor/EditorContext";
import { useModelContext } from "@/components/editor/ModelContext";
import ItemActionsMenu from "./ItemActionsMenu";

// Selection id of the project row at the top of the tree (not a model item).
export const PROJECT_ROW_ID = "__project__";

// The project itself, first in the tree; its Actions add a drawer, rename
// the project or export all of it.
const ProjectRow = ({ dictionary }: { dictionary: Dictionary }) => {
  const { selectedId, setSelectedId, renamingId, setRenamingId, setInputFieldFocused } = useEditorContext();
  const { model, setModel } = useModelContext();
  const [editing, setEditing] = useState(false);
  const selected = selectedId == PROJECT_ROW_ID;

  useEffect(() => {
    if (renamingId == PROJECT_ROW_ID) {
      setEditing(true);
      setRenamingId(undefined);
    }
  }, [renamingId, setRenamingId]);

  return (
    <div
      id="project-row"
      className={"flex flex-row items-center gap-1 px-1 py-0.5 text-sm font-semibold cursor-pointer " + (selected ? "tree-row selected" : "tree-row")}
      onClick={() => setSelectedId(PROJECT_ROW_ID)}
    >
      {editing ? (
        <input
          id="project-name-input"
          className="field-input min-h-0 ml-1 mr-auto px-1 min-w-0 font-normal"
          value={model.name ?? ""}
          autoFocus
          onFocus={(event) => {
            setInputFieldFocused(true);
            event.target.select();
          }}
          onBlur={() => {
            setEditing(false);
            setInputFieldFocused(false);
          }}
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.key == "Enter" || event.key == "Escape") (event.target as HTMLInputElement).blur();
          }}
          onChange={(event) => setModel((prev) => ({ ...prev, name: event.target.value }))}
        ></input>
      ) : (
        <span className="grow truncate" onDoubleClick={() => setEditing(true)}>
          {model.name || "Untitled project"}
        </span>
      )}
      {selected && <ItemActionsMenu dictionary={dictionary} project></ItemActionsMenu>}
    </div>
  );
};

export default ProjectRow;
