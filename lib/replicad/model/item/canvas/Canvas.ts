import { v4 as randomUUID } from "uuid";
import Item from "../../Item";
import ItemType from "../../ItemType";
import { zeroPoint } from "@/lib/Point3D";

// The drawer or toolbox the organizers are placed in. It is the root of
// every model: organizers are its children and inherit its grid size.
export type CanvasParams = {
  // Usable height above the baseplate, in mm.
  depth: number;
  gridSize: number;
  xCount: number;
  yCount: number;
};

type Canvas = {
  type: ItemType.Canvas;
  params: CanvasParams;
  items: Item[];
};

export const defaultCanvasParams = (): CanvasParams => ({
  depth: 60,
  gridSize: 42,
  xCount: 6,
  yCount: 4,
});

export const canvasItemOf = (
  params: CanvasParams,
  items: Item[] = []
): Item & Canvas => ({
  id: randomUUID(),
  type: ItemType.Canvas,
  name: "Canvas",
  params,
  items,
  translation: zeroPoint(),
  rotation: zeroPoint(),
});

export default Canvas;
