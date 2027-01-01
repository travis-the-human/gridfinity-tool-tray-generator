"use client";

import { DEFAULT_PART_COLOR, DEFAULT_TEXT_COLOR } from "@/lib/data/FilamentColors";

import { Dictionary } from "@/app/dictionaries";
import React, { memo, useEffect, useState } from "react";
import ReplicadMesh from "../../scene/ReplicadMesh";
import { useEditorContext } from "../../EditorContext";
import Item, { modelKeyOf } from "@/lib/replicad/model/Item";
import { isCuttingItem } from "@/lib/replicad/model/FlatItems";
import ToolHeightGhost from "./three/ToolHeightGhost";
import ItemType from "@/lib/replicad/model/ItemType";
import { useModelCache } from "../../cache/ModelCacheContext";
import { ReplicadMeshData } from "@/lib/replicad/WorkerResult";
import TransformControls from "./three/TransformControls";
import { useModelDataContext } from "../../ModelDataContext";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import ThreejsPrimitive from "./three/ThreejsPrimitive";
import FingerHoleMarkers from "./three/FingerHoleMarkers";
import { useErrorModal } from "@/components/error/ErrorContext";
import { useThemeColors } from "@/lib/theme/ThemeColors";

type Props = {
  dictionary: Dictionary;
  item: Item;
  onItemChange: (item: Item) => void;
  // Items drawn in this item's frame (text inside a tool cutout).
  children?: React.ReactNode;
};

const CanvasItem = memo(function CanvasItem({
  dictionary,
  item,
  onItemChange,
  children,
}: Props) {
  const theme = useThemeColors();
  const { modelData } = useModelDataContext();
  const { wireframe, selectedId, selectedIds } = useEditorContext();
  const { getModel } = useModelCache();
  const [model, setModel] = useState<ReplicadMeshData>();
  const [modelKey, setModelKey] = useState<string>();
  const { showError } = useErrorModal();

  useEffect(() => {
    const key = modelKeyOf(item);
    if (modelKey != key) {
      if (item.type == ItemType.Primitive) {
        setModel(undefined);
      }
      const work = getModel(item);
      work.promise
        .then((result) => {
          setModel(result);
          setModelKey(key);
        })
        .catch(showError);
      return () => {
        work.cancel();
      };
    }
  }, [getModel, item, modelKey, showError]);

  const isSelected = () => {
    if (selectedIds.includes(item.id)) return true;
    if (selectedId) {
      const { doesItem, findById } = forModelData(modelData);
      // Selecting the whole canvas highlights the floor, not every bin.
      const selected = findById(selectedId);
      if (!selected || selected.type == ItemType.Drawer) return false;
      return selectedId == item.id || doesItem(selectedId).hasChild(item.id);
    }
    return false;
  };

  const enableGizmo = () => {
    const isNotGridfinity = item.type != ItemType.Gridfinity;
    return isNotGridfinity && selectedId == item.id && selectedIds.length < 2;
  };

  const showWireframe = () => {
    if (item.type == ItemType.Gridfinity) {
      return wireframe;
    }
    return false;
  };

  const opacityOf = () => {
    if (item.type == ItemType.Gridfinity) {
      return wireframe ? 0 : 0.8;
    }
    // Cutouts and shapes are pockets: drawn see-through (outline kept) so the
    // pocket floor, and text on it, shows.
    if (isCuttingItem(item)) return isSelected() ? 0.35 : 0.2;
    return 1;
  };

  const colorOf = () => {
    if (item.type == ItemType.Gridfinity) {
      return item.params.color ?? DEFAULT_PART_COLOR;
    } else if (item.type == ItemType.Baseplate) {
      return item.params.color ?? DEFAULT_PART_COLOR;
    } else if (item.type == ItemType.Text) {
      return item.style == "cut" ? theme.partPocket : item.color ?? DEFAULT_TEXT_COLOR;
    } else if (item.type == ItemType.Contour) {
      return theme.partPocket;
    } else {
      return theme.partDark;
    }
  };

  return (
    <>
      <TransformControls
        item={item}
        enableGizmo={enableGizmo()}
        onItemChange={onItemChange}
      >
        {model && (
          <ReplicadMesh
            faces={model.faces}
            edges={model.edges}
            wireframe={showWireframe()}
            opacity={opacityOf()}
            id={item.id}
            selected={isSelected()}
            color={colorOf()}
          ></ReplicadMesh>
        )}

        <FingerHoleMarkers item={item} />
        <ToolHeightGhost item={item} />
        {children}

        {!model && item.type == ItemType.Primitive && (
          <ThreejsPrimitive
            item={item}
            wireframe={showWireframe()}
            opacity={opacityOf()}
            selected={isSelected()}
            color={colorOf()}
          ></ThreejsPrimitive>
        )}
      </TransformControls>
    </>
  );
});

export default CanvasItem;
