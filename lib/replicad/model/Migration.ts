import Item from "./Item";
import ItemType from "./ItemType";
import ModelData from "./ModelData";
import Drawer, {
  drawerItemOf,
  defaultDrawerParams,
} from "./item/drawer/Drawer";
import Gridfinity, {
  gridfinityItemOf,
  organizerTotalHeightOf,
} from "./item/gridfinity/Gridfinity";
import { defaultGridfinityParams } from "./item/gridfinity/GridfinityParams";
import { zeroPoint } from "@/lib/Point3D";

type Organizer = Item & Gridfinity;

// A project is a list of drawers (possibly empty, for a new project).
const isProject = (data: ModelData) =>
  data.items.every((it) => it.type == ItemType.Drawer);

// Organizers always use the drawer grid size.
const withDrawerGrid = (drawer: Item & Drawer): Item & Drawer => ({
  ...drawer,
  items: drawer.items.map((it) =>
    it.type == ItemType.Gridfinity && it.params.gridSize != drawer.params.gridSize
      ? { ...it, params: { ...it.params, gridSize: drawer.params.gridSize } }
      : it
  ),
});

// Older models are a flat list: one Gridfinity box first, everything after
// it is cut from (or added to) that box. They become a drawer holding one
// organizer that contains the old items, so nothing changes in the result.
// Drawers were called canvases before fork 2026.12.15.
const LEGACY_DRAWER_TYPE = "canvas";

const withDrawerType = (data: ModelData): ModelData => ({
  ...data,
  items: data.items.map((it) =>
    (it.type as string) == LEGACY_DRAWER_TYPE
      ? ({ ...it, type: ItemType.Drawer, name: it.name == "Canvas" ? "Drawer" : it.name } as Item)
      : it
  ),
});

export const migrateModelData = (input: ModelData): ModelData => {
  if (!input?.items) return input;
  const data = withDrawerType(input);
  if (isProject(data)) {
    return {
      ...data,
      items: data.items.map((it) => withDrawerGrid(it as Item & Drawer)),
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
  const drawer = drawerItemOf(
    {
      ...defaultDrawerParams(),
      gridSize: params.gridSize,
      xCount: Math.ceil(params.xSize),
      yCount: Math.ceil(params.ySize),
      depth: Math.max(
        defaultDrawerParams().depth,
        Math.ceil(organizerTotalHeightOf(params))
      ),
    },
    [organizer]
  );
  return { ...data, items: [drawer] };
};

// A new project has no drawer yet: the editor asks for its size first.
export const newProjectData = (): ModelData => ({ items: [] });

// A project with one default drawer holding one organizer.
export const newModelData = (): ModelData => {
  const canvasParams = defaultDrawerParams();
  const organizer = gridfinityItemOf(
    { ...defaultGridfinityParams(), gridSize: canvasParams.gridSize },
    [],
    { x: 0, y: 0 }
  );
  return { items: [drawerItemOf(canvasParams, [organizer])] };
};
