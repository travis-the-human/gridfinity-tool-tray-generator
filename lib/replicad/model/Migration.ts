import Item from "./Item";
import ItemType from "./ItemType";
import ModelData from "./ModelData";
import Canvas, {
  canvasItemOf,
  defaultCanvasParams,
} from "./item/canvas/Canvas";
import Gridfinity, {
  gridfinityItemOf,
  organizerTotalHeightOf,
} from "./item/gridfinity/Gridfinity";
import { defaultGridfinityParams } from "./item/gridfinity/GridfinityParams";
import { zeroPoint } from "@/lib/Point3D";

type Organizer = Item & Gridfinity;

// A project is a list of canvases (possibly empty, for a new project).
const isProject = (data: ModelData) =>
  data.items.every((it) => it.type == ItemType.Canvas);

// Organizers always use the canvas grid size.
const withCanvasGrid = (canvas: Item & Canvas): Item & Canvas => ({
  ...canvas,
  items: canvas.items.map((it) =>
    it.type == ItemType.Gridfinity && it.params.gridSize != canvas.params.gridSize
      ? { ...it, params: { ...it.params, gridSize: canvas.params.gridSize } }
      : it
  ),
});

// Older models are a flat list: one Gridfinity box first, everything after
// it is cut from (or added to) that box. They become a canvas holding one
// organizer that contains the old items, so nothing changes in the result.
export const migrateModelData = (data: ModelData): ModelData => {
  if (!data?.items) return data;
  if (isProject(data)) {
    return {
      ...data,
      items: data.items.map((it) => withCanvasGrid(it as Item & Canvas)),
    };
  }
  const boxIndex = data.items.findIndex((it) => it.type == ItemType.Gridfinity);
  const box: Organizer =
    boxIndex >= 0
      ? (data.items[boxIndex] as Organizer)
      : gridfinityItemOf(defaultGridfinityParams());
  const others = data.items.filter((_, index) => index != boxIndex);
  const organizer: Organizer = {
    ...box,
    name: box.name == "Gridfinity" ? "Organizer" : box.name,
    items: [...(box.items ?? []), ...others],
    cell: { x: 0, y: 0 },
    translation: zeroPoint(),
  };
  const params = organizer.params;
  const canvas = canvasItemOf(
    {
      ...defaultCanvasParams(),
      gridSize: params.gridSize,
      xCount: Math.ceil(params.xSize),
      yCount: Math.ceil(params.ySize),
      depth: Math.max(
        defaultCanvasParams().depth,
        Math.ceil(organizerTotalHeightOf(params))
      ),
    },
    [organizer]
  );
  return { ...data, items: [canvas] };
};

// A new project has no canvas yet: the editor asks for its size first.
export const newProjectData = (): ModelData => ({ items: [] });

// A project with one default canvas holding one organizer.
export const newModelData = (): ModelData => {
  const canvasParams = defaultCanvasParams();
  const organizer = gridfinityItemOf(
    { ...defaultGridfinityParams(), gridSize: canvasParams.gridSize },
    [],
    { x: 0, y: 0 }
  );
  return { items: [canvasItemOf(canvasParams, [organizer])] };
};
