"use client";

import { Dictionary } from "@/app/dictionaries";
import Button from "@/components/Button";
import { useEditorContext } from "@/components/editor/EditorContext";
import EditorHistoryType from "@/components/editor/history/EditorHistoryType";
import { useModelDataContext } from "@/components/editor/ModelDataContext";
import Item from "@/lib/replicad/model/Item";
import { gridfinityHeightOf } from "@/lib/replicad/model/item/gridfinity/Gridfinity";
import { primitiveOf } from "@/lib/replicad/model/item/Primitive";
import { defaultTranslationOf } from "@/lib/replicad/model/item/PrimitiveParams";
import PrimitiveType from "@/lib/replicad/model/item/PrimitiveType";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import React from "react";
import { Tooltip } from "react-tooltip";
import IconButton from "@/components/IconButton";
import getItemTypeIconFor from "../../icon/itemType/Icons";
import ItemType from "@/lib/replicad/model/ItemType";
import ActionButton from "../../../../../ui/action/ActionButton";

type Props = {
  dictionary: Dictionary;
  selectedItem?: Item;
};

const AddPrimitive = ({ dictionary, selectedItem }: Props) => {
  const { modelData, setModelData } = useModelDataContext();

  const { setSelectedId } = useEditorContext();

  const addPrimitive = () => {
    const { addItem, getParentIdForObjectCreation: parentIdForObjectCreation } =
      forModelData(modelData);

    const parentId = parentIdForObjectCreation(selectedItem);
    let primitive = primitiveOf(PrimitiveType.BOX);
    const parent = parentId ? forModelData(modelData).findById(parentId) : undefined;
    if (!parentId || parent?.type == ItemType.Gridfinity) {
      const gridfinityHeight = gridfinityHeightOf(modelData, parentId);
      primitive = {
        ...primitive,
        translation: defaultTranslationOf(primitive.params, gridfinityHeight),
      };
    }

    setModelData(
      addItem(primitive, parentId),
      EditorHistoryType.OBJ_ADDED,
      primitive.id
    );
    setSelectedId(primitive.id);
  };

  return (
    <>
      <ActionButton
        dictionary={dictionary}
        id={"add-primitive-button"}
        onClick={addPrimitive}
        icon={getItemTypeIconFor(ItemType.Primitive)}
        label="Bonus Pocket"
        tooltip="Add a box-shaped bonus pocket: set its size, corners and depth in its properties, or use Fit largest free rectangle there"
      ></ActionButton>
    </>
  );
};

export default AddPrimitive;
