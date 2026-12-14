"use client";

import { useEffect, useMemo } from "react";
import Item from "@/lib/replicad/model/Item";
import ItemType from "@/lib/replicad/model/ItemType";
import ModelData from "@/lib/replicad/model/ModelData";
import Canvas from "@/lib/replicad/model/item/canvas/Canvas";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import { findModificationOwnerId } from "@/lib/replicad/model/queries/FindParentId";
import { useEditorContext } from "./EditorContext";
import { useModelDataContext } from "./ModelDataContext";

export type CanvasItem = Item & Canvas;

export const canvasesOf = (modelData: ModelData): CanvasItem[] =>
  modelData.items.filter((it) => it.type == ItemType.Canvas) as CanvasItem[];

export const activeCanvasOf = (
  modelData: ModelData,
  activeCanvasId?: string
): CanvasItem | undefined => {
  const canvases = canvasesOf(modelData);
  return canvases.find((it) => it.id == activeCanvasId) ?? canvases[0];
};

// The canvas an item belongs to (the item itself, for a canvas).
export const canvasOfItem = (
  modelData: ModelData,
  itemId?: string
): CanvasItem | undefined => {
  if (!itemId) return;
  const { findById, findParentId } = forModelData(modelData);
  let id: string | undefined = itemId;
  while (id) {
    const item = findById(id);
    if (item?.type == ItemType.Canvas) return item as CanvasItem;
    id = findParentId(id) ?? findModificationOwnerId(modelData, id);
  }
};

export const useActiveCanvas = () => {
  const { modelData } = useModelDataContext();
  const { activeCanvasId } = useEditorContext();
  return useMemo(() => {
    const canvas = activeCanvasOf(modelData, activeCanvasId);
    return {
      canvas,
      canvases: canvasesOf(modelData),
      // Model data holding only the canvas on screen, for rendering and export.
      canvasData: { items: canvas ? [canvas] : [] } as ModelData,
    };
  }, [modelData, activeCanvasId]);
};

// Keeps the active canvas valid: it follows the selection (selecting an
// item shows its canvas) and falls back to the first canvas when the
// active one is deleted.
export const useActiveCanvasSync = () => {
  const { modelData } = useModelDataContext();
  const { selectedId, activeCanvasId, setActiveCanvasId } = useEditorContext();

  useEffect(() => {
    const canvas = canvasOfItem(modelData, selectedId);
    if (canvas && canvas.id != activeCanvasId) setActiveCanvasId(canvas.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  useEffect(() => {
    const canvases = canvasesOf(modelData);
    if (!canvases.some((it) => it.id == activeCanvasId)) {
      setActiveCanvasId(canvases[0]?.id);
    }
  }, [modelData, activeCanvasId, setActiveCanvasId]);
};
