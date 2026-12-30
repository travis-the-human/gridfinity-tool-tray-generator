"use client";

import { Dictionary } from "@/app/dictionaries";
import { useEditorContext } from "@/components/editor/EditorContext";
import EditorHistoryType from "@/components/editor/history/EditorHistoryType";
import { useModelDataContext } from "@/components/editor/ModelDataContext";
import Item from "@/lib/replicad/model/Item";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import Gridfinity from "@/lib/replicad/model/item/gridfinity/Gridfinity";
import { MIN_POCKET_SIZE, planPocket, POCKET_CORNER_RADIUS } from "@/lib/replicad/model/item/gridfinity/CreatePocket";
import { primitiveOf } from "@/lib/replicad/model/item/Primitive";
import PrimitiveType from "@/lib/replicad/model/item/PrimitiveType";
import ActionButton from "../../../../ui/action/ActionButton";
import getItemTypeIconFor from "../icon/itemType/Icons";
import ItemType from "@/lib/replicad/model/ItemType";

type Props = { dictionary: Dictionary; organizer: Item & Gridfinity };

const CreatePocket = ({ dictionary, organizer }: Props) => {
  const { modelData, setModelData } = useModelDataContext();
  const { setSelectedId, setNotice } = useEditorContext();

  const create = () => {
    const plan = planPocket(organizer);
    if (!plan) {
      setNotice(
        `No room for a bonus pocket of at least ${MIN_POCKET_SIZE} × ${MIN_POCKET_SIZE} mm with ${organizer.params.wallThickness} mm walls around it.`
      );
      return;
    }
    const base = primitiveOf(PrimitiveType.BOX);
    const pocket = {
      ...base,
      name: "Bonus Pocket",
      params: {
        type: PrimitiveType.BOX,
        width: plan.width,
        length: plan.length,
        height: plan.depth,
        cornerRadius: Math.min(POCKET_CORNER_RADIUS, plan.width / 2, plan.length / 2),
        chamfer: plan.chamfer,
      },
      translation: { x: plan.center.x, y: plan.center.y, z: (organizer.params.wallThickness ?? 0) },
    } as Item;
    setModelData(forModelData(modelData).addItem(pocket, organizer.id), EditorHistoryType.OBJ_ADDED, pocket.id);
    setSelectedId(pocket.id);
    setNotice(`Added a ${plan.width} × ${plan.length} mm bonus pocket, ${plan.depth.toFixed(1)} mm deep.`);
  };

  return (
    <ActionButton
      dictionary={dictionary}
      id="create-pocket-button"
      onClick={create}
      icon={getItemTypeIconFor(ItemType.Primitive)}
      label="Create bonus pocket"
      tooltip="Add the largest rectangular pocket that fits in the free space, keeping the wall thickness from the walls, tool pockets and text"
    ></ActionButton>
  );
};

export default CreatePocket;
