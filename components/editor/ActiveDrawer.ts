"use client";

import { useEffect, useMemo } from "react";
import Item from "@/lib/replicad/model/Item";
import ItemType from "@/lib/replicad/model/ItemType";
import ModelData from "@/lib/replicad/model/ModelData";
import Drawer from "@/lib/replicad/model/item/drawer/Drawer";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import { findModificationOwnerId } from "@/lib/replicad/model/queries/FindParentId";
import { useEditorContext } from "./EditorContext";
import { useModelDataContext } from "./ModelDataContext";

export type CanvasItem = Item & Drawer;

export const drawersOf = (modelData: ModelData): CanvasItem[] =>
  modelData.items.filter((it) => it.type == ItemType.Drawer) as CanvasItem[];

export const activeDrawerOf = (
  modelData: ModelData,
  activeDrawerId?: string
): CanvasItem | undefined => {
  const drawers = drawersOf(modelData);
  return drawers.find((it) => it.id == activeDrawerId) ?? drawers[0];
};

// The drawer an item belongs to (the item itself, for a drawer).
export const drawerOfItem = (
  modelData: ModelData,
  itemId?: string
): CanvasItem | undefined => {
  if (!itemId) return;
  const { findById, findParentId } = forModelData(modelData);
  let id: string | undefined = itemId;
  while (id) {
    const item = findById(id);
    if (item?.type == ItemType.Drawer) return item as CanvasItem;
    id = findParentId(id) ?? findModificationOwnerId(modelData, id);
  }
};

export const useActiveDrawer = () => {
  const { modelData } = useModelDataContext();
  const { activeDrawerId } = useEditorContext();
  return useMemo(() => {
    const drawer = activeDrawerOf(modelData, activeDrawerId);
    return {
      drawer,
      drawers: drawersOf(modelData),
      // Model data holding only the drawer on screen, for rendering and export.
      drawerData: { items: drawer ? [drawer] : [] } as ModelData,
    };
  }, [modelData, activeDrawerId]);
};

// Keeps the active drawer valid: it follows the selection (selecting an
// item shows its drawer) and falls back to the first drawer when the
// active one is deleted.
export const useActiveDrawerSync = () => {
  const { modelData } = useModelDataContext();
  const { selectedId, setSelectedId, activeDrawerId, setActiveDrawerId } =
    useEditorContext();

  useEffect(() => {
    const drawer = drawerOfItem(modelData, selectedId);
    if (drawer && drawer.id != activeDrawerId) setActiveDrawerId(drawer.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  useEffect(() => {
    const drawers = drawersOf(modelData);
    if (!drawers.some((it) => it.id == activeDrawerId)) {
      setActiveDrawerId(drawers[0]?.id);
    }
  }, [modelData, activeDrawerId, setActiveDrawerId]);

  // With nothing selected, the drawer on screen is selected, so its row in
  // the tree shows the Actions menu.
  useEffect(() => {
    if (selectedId) return;
    const drawer = activeDrawerOf(modelData, activeDrawerId);
    if (drawer) setSelectedId(drawer.id);
  }, [selectedId, modelData, activeDrawerId, setSelectedId]);
};
