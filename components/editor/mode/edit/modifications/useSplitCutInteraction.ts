import { useCallback } from "react";
import SplitCut, {
  forSplitCut,
  reconstructSplitCuts,
  splitCutUsing,
} from "@/lib/replicad/model/item/gridfinity/SplitCut";
import deepEqual from "@/lib/utils/Objects";
import { useGridfinitySplitContext } from "../GridfinitySplitContext";

// Hover and click behaviour for one grid-line segment: hovering previews
// the longest valid cut through it, clicking adds that cut or removes the
// cut already running through it.
const useSplitCutInteraction = (xCount: number, yCount: number) => {
  const { highlighted, setHighlighted, selected, setSelected } =
    useGridfinitySplitContext();

  const cutThrough = useCallback(
    (vertical: boolean, x: number, y: number): { cut: SplitCut; existing: boolean } => {
      const existing = selected.find((it) =>
        vertical
          ? forSplitCut(it).containsVerticalLine(x, y)
          : forSplitCut(it).containsHorizontalLine(x, y)
      );
      if (existing) return { cut: existing, existing: true };
      const builder = splitCutUsing(xCount, yCount, selected);
      return {
        cut: vertical ? builder.createVertical(x, y) : builder.createHorizontal(x, y),
        existing: false,
      };
    },
    [selected, xCount, yCount]
  );

  const highlight = useCallback(
    (vertical: boolean, x: number, y: number) => {
      const { cut } = cutThrough(vertical, x, y);
      setHighlighted({ splitCut: cut, mousePoint: { x, y } });
    },
    [cutThrough, setHighlighted]
  );

  const clearHighlight = useCallback(() => setHighlighted(undefined), [setHighlighted]);

  const toggle = useCallback(
    (vertical: boolean, x: number, y: number) => {
      const { cut, existing } = cutThrough(vertical, x, y);
      if (existing) {
        const remaining = selected.filter((it) => !deepEqual(it, cut));
        setSelected(reconstructSplitCuts(xCount, yCount, remaining));
      } else {
        setSelected([...selected, cut]);
      }
    },
    [cutThrough, selected, setSelected, xCount, yCount]
  );

  const isSelected = useCallback(
    (vertical: boolean, x: number, y: number) =>
      selected.some((it) =>
        vertical
          ? forSplitCut(it).containsVerticalLine(x, y)
          : forSplitCut(it).containsHorizontalLine(x, y)
      ),
    [selected]
  );

  const isHighlighted = useCallback(
    (vertical: boolean, x: number, y: number) =>
      vertical
        ? forSplitCut(highlighted).containsVerticalLine(x, y)
        : forSplitCut(highlighted).containsHorizontalLine(x, y),
    [highlighted]
  );

  return { highlight, clearHighlight, toggle, isSelected, isHighlighted };
};

export default useSplitCutInteraction;
