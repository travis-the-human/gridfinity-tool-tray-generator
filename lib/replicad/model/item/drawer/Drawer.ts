import { v4 as randomUUID } from "uuid";
import Item from "../../Item";
import ItemType from "../../ItemType";
import { zeroPoint } from "@/lib/Point3D";

// The drawer or toolbox the organizers are placed in. It is the root of
// every model: organizers are its children and inherit its grid size.
export type DrawerParams = {
  // Usable height above the baseplate, in mm.
  depth: number;
  gridSize: number;
  xCount: number;
  yCount: number;
  // Inside size of the drawer, in mm, when known (0 = not set). The grid is
  // centred in it; a baseplate can fill the margin.
  drawerWidth?: number;
  drawerLength?: number;
};

type Drawer = {
  type: ItemType.Drawer;
  params: DrawerParams;
  items: Item[];
};

export const defaultDrawerParams = (): DrawerParams => ({
  depth: 60,
  gridSize: 42,
  xCount: 6,
  yCount: 4,
});

// Margin between the grid and the drawer walls on each side, in mm.
export const drawerMarginOf = (params: DrawerParams) => {
  const gridWidth = params.xCount * params.gridSize;
  const gridLength = params.yCount * params.gridSize;
  return {
    x: Math.max(0, ((params.drawerWidth ?? 0) - gridWidth) / 2),
    y: Math.max(0, ((params.drawerLength ?? 0) - gridLength) / 2),
  };
};

export const drawerItemOf = (
  params: DrawerParams,
  items: Item[] = [],
  name = "Drawer"
): Item & Drawer => ({
  id: randomUUID(),
  type: ItemType.Drawer,
  name,
  params,
  items,
  translation: zeroPoint(),
  rotation: zeroPoint(),
});

export default Drawer;

// As many grid cells as fit inside the drawer, or undefined when the drawer
// size is not set.
export const cellsFittingDrawer = (
  params: Pick<DrawerParams, "gridSize" | "drawerWidth" | "drawerLength">
) => {
  const { gridSize, drawerWidth = 0, drawerLength = 0 } = params;
  if (gridSize <= 0 || drawerWidth < gridSize || drawerLength < gridSize) return undefined;
  return {
    x: Math.floor(drawerWidth / gridSize + 1e-9),
    y: Math.floor(drawerLength / gridSize + 1e-9),
  };
};
