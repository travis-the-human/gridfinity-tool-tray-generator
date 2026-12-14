"use client";

import React from "react";
import { useEditorContext } from "@/components/editor/EditorContext";
import { useActiveCanvas } from "@/components/editor/ActiveCanvas";
import getItemTypeIconFor from "../icon/itemType/Icons";
import ItemType from "@/lib/replicad/model/ItemType";

// The project's canvases. One is shown at a time; clicking another switches
// the view and the item tree to it.
const CanvasSwitcher = () => {
  const { canvas: active, canvases } = useActiveCanvas();
  const { setActiveCanvasId, setSelectedId, setNewCanvasDialogOpen } = useEditorContext();

  return (
    <div id="canvas-switcher" className="border-b border-black/20 dark:border-white/30 pb-1 mb-1">
      <div className="flex flex-row items-center px-1 pt-1">
        <span className="text-xs font-semibold uppercase tracking-wide opacity-60 grow">
          Canvases
        </span>
        <button
          id="add-canvas-button"
          type="button"
          className="text-xs px-1.5 py-0.5 rounded border border-black/30 dark:border-white/40 hover:bg-gray/30"
          onClick={() => setNewCanvasDialogOpen(true)}
          title="Add another canvas (drawer) to the project"
        >
          + Canvas
        </button>
      </div>
      <ul>
        {canvases.map((canvas) => {
          const isActive = canvas.id == active?.id;
          return (
            <li key={canvas.id}>
              <button
                type="button"
                className={
                  "canvas-tab w-full flex flex-row items-center gap-1 px-1 py-0.5 text-sm text-left rounded " +
                  (isActive ? "bg-black text-white dark:bg-white dark:text-black" : "hover:bg-gray/30")
                }
                onClick={() => {
                  setActiveCanvasId(canvas.id);
                  setSelectedId(canvas.id);
                }}
              >
                <span className="size-4 shrink-0">{getItemTypeIconFor(ItemType.Canvas)}</span>
                <span className="grow truncate">{canvas.name}</span>
                <span className="text-xs opacity-70">
                  {canvas.params.xCount}×{canvas.params.yCount}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default CanvasSwitcher;
