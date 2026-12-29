"use client";

import { Dictionary } from "@/app/dictionaries";
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Item from "@/lib/replicad/model/Item";
import ContextActions from "../action/ContextActions";
import MultiCutoutActions from "../action/contour/MultiCutoutActions";
import { useEditorContext } from "@/components/editor/EditorContext";

type Props = {
  dictionary: Dictionary;
  item?: Item;
  // The project row's menu instead of an item's.
  project?: boolean;
};

const MENU_WIDTH = 240;

// "Actions" pull-down on the selected tree row: everything that can be done
// with that item. The menu stays mounted (hidden) while the item is
// selected, so dialogs it opens stay open and keyboard shortcuts such as the
// organizer's arrow keys keep working.
const ItemActionsMenu = ({ dictionary, item, project }: Props) => {
  const { selectedIds } = useEditorContext();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ left: 0, top: 0 });
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const place = useCallback(() => {
    const button = buttonRef.current;
    const panel = panelRef.current;
    if (!button) return;
    const rect = button.getBoundingClientRect();
    const height = panel?.offsetHeight ?? 300;
    const below = rect.bottom + 4;
    const top =
      below + height > window.innerHeight - 8 ? Math.max(8, rect.top - height - 4) : below;
    const left = Math.min(rect.left, window.innerWidth - MENU_WIDTH - 8);
    setPosition({ left, top });
  }, []);

  useLayoutEffect(() => {
    if (open) place();
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => event.key == "Escape" && setOpen(false);
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", place);
    };
  }, [open, place]);

  const panel = (
    <div
      ref={panelRef}
      id="item-actions-menu"
      role="menu"
      className={
        "action-menu fixed z-40 flex flex-col gap-2 p-2 rounded-lg shadow-lg border border-black/20 dark:border-white/30 bg-white dark:bg-black text-black dark:text-white " +
        (open ? "visible" : "invisible pointer-events-none")
      }
      style={{ left: position.left, top: position.top, width: MENU_WIDTH }}
      // Keep clicks from reaching the tree row (it would re-select the item).
      onClick={(event) => {
        event.stopPropagation();
        if ((event.target as HTMLElement).closest("button")) setOpen(false);
      }}
    >
      {!project && selectedIds.length > 1 ? (
        <MultiCutoutActions dictionary={dictionary}></MultiCutoutActions>
      ) : (
        <ContextActions dictionary={dictionary} item={item} project={project}></ContextActions>
      )}
    </div>
  );

  return (
    <>
      <button
        ref={buttonRef}
        id="item-actions-button"
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex flex-row items-center gap-0.5 px-1.5 h-6 rounded border border-current text-xs whitespace-nowrap"
        onClick={(event) => {
          event.stopPropagation();
          setOpen((current) => !current);
        }}
      >
        Actions
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="size-3.5">
          <path fillRule="evenodd" d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
        </svg>
      </button>
      {mounted && createPortal(panel, document.body)}
    </>
  );
};

export default ItemActionsMenu;
