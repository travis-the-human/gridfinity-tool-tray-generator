"use client";

import React from "react";
import { useEditorContext } from "@/components/editor/EditorContext";
import { useActiveDrawer } from "@/components/editor/ActiveDrawer";
import getItemTypeIconFor from "../icon/itemType/Icons";
import ItemType from "@/lib/replicad/model/ItemType";

// The project's drawers. One is shown at a time; clicking another switches
// the view and the item tree to it.
const DrawerSwitcher = () => {
  const { drawer: active, drawers } = useActiveDrawer();
  const { setActiveDrawerId, setSelectedId, setNewDrawerDialogOpen } = useEditorContext();

  return (
    <div id="drawer-switcher" className="border-b border-black/20 dark:border-white/30 pb-1 mb-1">
      <div className="flex flex-row items-center px-1 pt-1">
        <span className="text-xs font-semibold uppercase tracking-wide opacity-60 grow">
          Drawers
        </span>
        <button
          id="add-drawer-button"
          type="button"
          className="text-xs px-1.5 py-0.5 rounded border border-black/30 dark:border-white/40 hover:bg-gray/30"
          onClick={() => setNewDrawerDialogOpen(true)}
          title="Add another drawer to the project"
        >
          + Drawer
        </button>
      </div>
      <ul>
        {drawers.map((drawer) => {
          const isActive = drawer.id == active?.id;
          return (
            <li key={drawer.id}>
              <button
                type="button"
                className={
                  "drawer-tab w-full flex flex-row items-center gap-1 px-1 py-0.5 text-sm text-left rounded " +
                  (isActive ? "bg-black text-white dark:bg-white dark:text-black" : "hover:bg-gray/30")
                }
                onClick={() => {
                  setActiveDrawerId(drawer.id);
                  setSelectedId(drawer.id);
                }}
              >
                <span className="size-4 shrink-0">{getItemTypeIconFor(ItemType.Drawer)}</span>
                <span className="grow truncate">{drawer.name}</span>
                <span className="text-xs opacity-70">
                  {drawer.params.xCount}×{drawer.params.yCount}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default DrawerSwitcher;
