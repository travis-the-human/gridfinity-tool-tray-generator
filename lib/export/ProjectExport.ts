import ModelData from "../replicad/model/ModelData";
import Item from "../replicad/model/Item";
import ItemType from "../replicad/model/ItemType";
import Drawer from "../replicad/model/item/drawer/Drawer";
import { partNamesOf } from "../replicad/PartNames";
import { forModelData } from "../replicad/model/ForModelData";

export type ExportFormat = "stl" | "step" | "3mf";

export type ExportOptions = { plateWidth?: number; plateDepth?: number; title?: string };

// One drawer's worth of parts to build, already narrowed to what was chosen.
export type ExportJob = {
  drawerName: string;
  data: ModelData;
  partNames: string[];
};

type DrawerItem = Item & Drawer;

const drawersIn = (modelData: ModelData) =>
  modelData.items.filter((it) => it.type == ItemType.Drawer) as DrawerItem[];

const jobOf = (drawer: DrawerItem, items: Item[]): ExportJob => {
  const data: ModelData = { items: [{ ...drawer, items } as DrawerItem] };
  return { drawerName: drawer.name, data, partNames: partNamesOf(data) };
};

const drawerOf = (modelData: ModelData, itemId: string): DrawerItem | undefined => {
  const { findById, findParentId } = forModelData(modelData);
  let id: string | undefined = itemId;
  while (id) {
    const item = findById(id);
    if (item?.type == ItemType.Drawer) return item as DrawerItem;
    id = findParentId(id);
  }
};

// The organizer (or baseplate) directly in the drawer that holds the item.
const topLevelItemOf = (drawer: DrawerItem, itemId: string): Item | undefined => {
  const contains = (item: Item): boolean =>
    item.id == itemId || (((item as any).items ?? []) as Item[]).some(contains);
  return drawer.items.find(contains);
};

const hasParts = (job: ExportJob) => job.partNames.length > 0;

// Everything in the project, one job per drawer.
export const projectExportJobs = (modelData: ModelData): ExportJob[] =>
  drawersIn(modelData)
    .map((drawer) => jobOf(drawer, drawer.items))
    .filter(hasParts);

// Everything in (or below) the selected item: a whole drawer, one organizer
// with its split pieces, or the baseplate. A tool cutout exports its organizer.
export const itemExportJobs = (modelData: ModelData, itemId: string): ExportJob[] => {
  const drawer = drawerOf(modelData, itemId);
  if (!drawer) return [];
  if (drawer.id == itemId) return [jobOf(drawer, drawer.items)].filter(hasParts);
  const top = topLevelItemOf(drawer, itemId);
  return top ? [jobOf(drawer, [top])].filter(hasParts) : [];
};

export const exportPartCount = (jobs: ExportJob[]) =>
  jobs.reduce((sum, job) => sum + job.partNames.length, 0);
