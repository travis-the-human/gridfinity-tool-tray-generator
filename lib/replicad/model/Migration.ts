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
import { queryContourList } from "@/lib/data/contour/ContourPoints";
import { pullPlacementOf } from "./item/contour/FingerPull";
import { normalizeModelData } from "./Normalize";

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

const withFingerHolesData = (data: ModelData): ModelData => {
  const items = data.items.map(withFingerHoles);
  return items.some((it, i) => it != data.items[i]) ? { ...data, items } : data;
};

const withDrawerType = (data: ModelData): ModelData => ({
  ...data,
  items: data.items.map((it) =>
    (it.type as string) == LEGACY_DRAWER_TYPE
      ? ({ ...it, type: ItemType.Drawer, name: it.name == "Canvas" ? "Drawer" : it.name } as Item)
      : it
  ),
});

// Finger pulls (slots on the outline, fork 2026.12.14) became finger holes
// placed anywhere: each pull becomes a hole centred on the outline where the
// pull was, with the same depth below the floor.
const withFingerHoles = (item: Item): Item => {
  let result = item;
  if (item.type == ItemType.Contour && item.cutout?.fingerPulls) {
    const { fingerPulls, pullWidth, pullReach, pullInset, pullExtraDepth, ...cutout } =
      item.cutout;
    let holes = cutout.fingerHoles ?? [];
    if (!cutout.fingerHoles && fingerPulls.length > 0 && item.points.length > 0) {
      const outer = queryContourList(item.points).findLargestContourOf().contour.points;
      holes = fingerPulls.map((it) => pullPlacementOf(outer, it).edge);
    }
    void pullReach;
    void pullInset;
    result = {
      ...item,
      cutout: {
        ...cutout,
        fingerHoles: holes,
        holeDiameter: cutout.holeDiameter ?? pullWidth,
        holeDepth: cutout.holeDepth ?? pullExtraDepth,
      },
    } as Item;
  }
  if ("items" in result && Array.isArray((result as any).items)) {
    const items = (result as any).items as Item[];
    const migrated = items.map(withFingerHoles);
    if (migrated.some((it, i) => it != items[i])) {
      result = { ...result, items: migrated } as Item;
    }
  }
  return result;
};

export const migrateModelData = (raw: ModelData): ModelData => {
  if (!raw?.items) return raw;
  return normalizeModelData(migrateItems(raw));
};

const migrateItems = (input: ModelData): ModelData => {
  const data = withFingerHolesData(withDrawerType(input));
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
