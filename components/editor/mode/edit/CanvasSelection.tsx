"use client";

import React, { ReactNode } from "react";
import { useEditorContext } from "../../EditorContext";
import { Select } from "@react-three/drei";
import { useModelDataContext } from "../../ModelDataContext";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import ItemType from "@/lib/replicad/model/ItemType";
import { dragJustEnded } from "./drawer/DraggableOrganizer";
import { isMultiSelectClick, useModifierTracking, useToggleSelect } from "./MultiSelect";

type Props = {
  children: ReactNode;
};

const CanvasSelection = ({ children }: Props) => {
  const { modelData } = useModelDataContext();
  const {
    selectedId,
    setSelectedId,
    transformEditFocused,
    setTransformEditFocused,
  } = useEditorContext();
  const toggleSelect = useToggleSelect();
  useModifierTracking();

  const itemIdOf = (obj: any): string | undefined => {
    if (obj.length > 0) {
      return obj[0].userData?.id;
    }
  };

  const onSelected = (obj: any) => {
    if (transformEditFocused) {
      setTransformEditFocused(false);
      return;
    }
    if (dragJustEnded()) return;
    const itemId = itemIdOf(obj);
    if (itemId && isMultiSelectClick()) {
      toggleSelect(itemId);
      return;
    }
    if (itemId) {
      const { haveSameParentsAs, haveNestedSibling } =
        forModelData(modelData).doesItem(itemId);
      const parentId = forModelData(modelData).findParentId(itemId);
      const parent = parentId
        ? forModelData(modelData).findById(parentId)
        : undefined;
      // Organizers sit directly on the drawer: one click selects them.
      if (parent?.type == ItemType.Drawer) {
        setSelectedId(itemId);
        return;
      }
      if (parentId) {
        if (parentId == selectedId) {
          setSelectedId(itemId);
        } else {
          if (haveSameParentsAs(selectedId) || haveNestedSibling(selectedId)) {
            setSelectedId(itemId);
          } else {
            setSelectedId(parentId);
          }
        }
      } else {
        setSelectedId(itemId);
      }
    }
  };

  return (
    <Select onChangePointerUp={(obj) => onSelected(obj)}>{children}</Select>
  );
};

export default CanvasSelection;
