"use client";

import { useCallback, useEffect } from "react";
import { useEditorContext } from "@/components/editor/EditorContext";
import { useModelDataContext } from "@/components/editor/ModelDataContext";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import ItemType from "@/lib/replicad/model/ItemType";

let modifierDown = false;

// Whether Ctrl (Cmd on a Mac) was held for the click being handled; the 3D
// view's selection callback doesn't pass the pointer event on.
export const isMultiSelectClick = () => modifierDown;

export const useModifierTracking = () => {
  useEffect(() => {
    const update = (event: KeyboardEvent | PointerEvent | MouseEvent) => {
      modifierDown = event.ctrlKey || event.metaKey;
    };
    window.addEventListener("keydown", update, true);
    window.addEventListener("keyup", update, true);
    window.addEventListener("pointerdown", update, true);
    window.addEventListener("pointerup", update, true);
    return () => {
      window.removeEventListener("keydown", update, true);
      window.removeEventListener("keyup", update, true);
      window.removeEventListener("pointerdown", update, true);
      window.removeEventListener("pointerup", update, true);
    };
  }, []);
};

// Ctrl-click: adds a tool cutout to the selection, or takes it out. Only
// cutouts of one organizer go together; anything else starts afresh.
export const useToggleSelect = () => {
  const { selectedId, setSelectedId, selectedIds, setSelectedIds } = useEditorContext();
  const { modelData } = useModelDataContext();
  return useCallback(
    (id: string) => {
      const { findById, findParentId } = forModelData(modelData);
      const current = selectedIds.length > 0 ? selectedIds : selectedId ? [selectedId] : [];
      const item = findById(id);
      const base = current.length > 0 ? findById(current[0]) : undefined;
      const sameGroup =
        item?.type == ItemType.Contour &&
        base?.type == ItemType.Contour &&
        findParentId(id) == findParentId(base.id);
      if (!sameGroup) {
        setSelectedIds([]);
        setSelectedId(id);
        return;
      }
      if (current.includes(id)) {
        const next = current.filter((it) => it != id);
        setSelectedIds(next.length > 1 ? next : []);
        setSelectedId(next[next.length - 1]);
      } else {
        const next = [...current, id];
        setSelectedIds(next);
        setSelectedId(id);
      }
    },
    [modelData, selectedId, selectedIds, setSelectedId, setSelectedIds]
  );
};

export const useIsSelected = () => {
  const { selectedId, selectedIds } = useEditorContext();
  return (id: string) => id == selectedId || selectedIds.includes(id);
};
