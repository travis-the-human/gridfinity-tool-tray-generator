"use client";

import { Dictionary } from "@/app/dictionaries";
import EditorHistoryType from "@/components/editor/history/EditorHistoryType";
import { useModelDataContext } from "@/components/editor/ModelDataContext";
import Item from "@/lib/replicad/model/Item";
import ItemType from "@/lib/replicad/model/ItemType";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import { placedTextFor, toCutoutFrame } from "@/lib/replicad/model/item/PlacedText";
import { centreInPocketShift } from "@/lib/replicad/model/item/TextSurface";
import ActionButton from "../../../../ui/action/ActionButton";

type Props = { dictionary: Dictionary; text: Item };

const AXES: { axes: "x" | "y" | "both"; label: string; tip: string }[] = [
  { axes: "x", label: "X", tip: "Centre left–right in the pocket under the text" },
  { axes: "y", label: "Y", tip: "Centre front–back in the pocket under the text" },
  { axes: "both", label: "Both", tip: "Centre in the pocket under the text" },
];

// Moves the text so its middle is at the middle of the pocket it sits on.
const CenterInPocket = ({ dictionary, text }: Props) => {
  const { modelData, setModelData } = useModelDataContext();
  const { findParentId, findById, updateItem } = forModelData(modelData);
  const { organizer, placed } = placedTextFor(text.id, findParentId, findById);
  const shiftOf = (axes: "x" | "y" | "both") =>
    organizer && placed ? centreInPocketShift(organizer, placed.world as any, axes) : undefined;
  const onPocket = !!shiftOf("both");

  const centre = (axes: "x" | "y" | "both") => () => {
    const shift = shiftOf(axes);
    if (!shift || !placed) return;
    const world = placed.world;
    const t = world.translation ?? { x: 0, y: 0, z: 0 };
    const movedWorld = { ...world, translation: { ...t, x: t.x + shift.x, y: t.y + shift.y } };
    const moved =
      placed.cutout && placed.cutout.type == ItemType.Contour
        ? ({ ...text, ...toCutoutFrame(movedWorld, placed.cutout) } as Item)
        : ({ ...text, translation: movedWorld.translation } as Item);
    setModelData(updateItem(moved), EditorHistoryType.OBJ_UPDATED, text.id);
  };

  return (
    <div className="action-row flex flex-row gap-1" id="center-in-pocket">
      {AXES.map(({ axes, label, tip }) => (
        <ActionButton
          key={axes}
          dictionary={dictionary}
          id={`center-in-pocket-${axes}`}
          onClick={centre(axes)}
          label={label}
          disabled={!onPocket}
          tooltip={onPocket ? tip : "The text's middle isn't over a pocket"}
        ></ActionButton>
      ))}
    </div>
  );
};

export default CenterInPocket;
