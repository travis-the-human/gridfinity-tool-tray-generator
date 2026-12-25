"use client";

import { Dictionary } from "@/app/dictionaries";
import React, { useEffect, useState } from "react";
import { useEditorContext } from "@/components/editor/EditorContext";
import { useModelContext } from "@/components/editor/ModelContext";
import ItemActionsMenu from "./ItemActionsMenu";

// Selection id of the project row at the top of the tree (not a model item).
export const PROJECT_ROW_ID = "__project__";

const PROJECT_ICON = (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-4">
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 0 1 4.5 9.75h15A2.25 2.25 0 0 1 21.75 12v.75m-8.69-6.44-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z" />
  </svg>
);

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
      className={"flex flex-row items-center gap-1 px-1 py-0.5 text-sm font-semibold cursor-pointer " + (selected ? "bg-gray" : "")}
      onClick={() => setSelectedId(PROJECT_ROW_ID)}
    >
      <span className="size-4 shrink-0">{PROJECT_ICON}</span>
      {editing ? (
        <input
          id="project-name-input"
          className="ml-1 mr-auto px-1 border border-black dark:border-white rounded bg-white dark:bg-black text-black dark:text-white min-w-0 font-normal"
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
