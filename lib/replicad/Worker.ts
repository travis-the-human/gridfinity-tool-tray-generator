import ModelData from "./model/ModelData";
import * as Comlink from "comlink";
import { namedPartsOf, NamedPart } from "./ModelProcessor";
import Item from "./model/Item";
import ItemType from "./model/ItemType";
import ReplicadModelData from "./draw/ReplicadModelData";
import { drawItem } from "./draw/Draw";
import { v4 as randomUUID } from "uuid";
import { waitForInitialization } from "./WorkerInitialization";
import ReplicadResult from "./WorkerResult";
import { exportSTEP, makeBox, Shape3D, WrappingObj } from "replicad";
import Contour from "./model/item/contour/Contour";
import { drawCutout } from "./draw/Cutout";
import { defaultCutoutParams } from "./model/item/contour/CutoutParams";
import Drawer from "./model/item/drawer/Drawer";
import { ExportFormat, ExportJob } from "../export/ProjectExport";

const asResult = (
  data: ReplicadModelData[],
  messageId?: string
): ReplicadResult => {
  return {
    messageId: messageId ? messageId : randomUUID(),
    models: data.map((it) => asMesh(it)),
  };
};

const asMesh = (data: ReplicadModelData) => {
  return {
    faces: data.mesh(),
    edges: data.meshEdges(),
  };
};

const processItem = async (item: Item) => {
  await waitForInitialization();
  if (item.type == ItemType.Group) {
    throw new Error("Group not supported!");
  }
  if (item.type == ItemType.GridfinitySplit) {
    throw new Error("Gridfinity split is not supported!");
  }
  if (item.type == ItemType.ContourShell) {
    throw new Error("Contour Shell is not supported!");
  }
  if (item.type == ItemType.Drawer || item.type == ItemType.Baseplate) {
    throw new Error("Drawer and baseplate are drawn by the viewer while editing!");
  }
  console.debug("Processing item", item.id, item.type);

  return asResult([drawItem(item)]);
};

// A block with the tool's pocket cut into it, for the pocket depths step.
const processPocketPreview = async (item: Item & Contour) => {
  await waitForInitialization();
  const tool = drawCutout(item.points, item.height, item.cutout ?? defaultCutoutParams(), item.zones);
  const [[minX, minY], [maxX, maxY]] = tool.boundingBox.bounds;
  const margin = 8;
  const block = makeBox(
    [minX - margin, minY - margin, -item.height - 4],
    [maxX + margin, maxY + margin, 0]
  );
  return asResult([block.cut(tool)]);
};

type ResultCache = {
  key: string | undefined;
  modelPromise: Promise<NamedPart[]> | undefined;
};

const cachedResult: ResultCache = {
  key: undefined,
  modelPromise: undefined,
};

const replicadModelDataOf = (
  modelData: ModelData
): Promise<NamedPart[]> => {
  const key = JSON.stringify(modelData);
  let result: Promise<NamedPart[]>;
  if (key == cachedResult.key && cachedResult.modelPromise) {
    result = cachedResult.modelPromise;
  } else {
    result = new Promise<NamedPart[]>(async (resolve, reject) => {
      try {
        resolve(namedPartsOf(modelData));
      } catch (e) {
        reject(e);
      }
    });
    cachedResult.key = key;
    cachedResult.modelPromise = result;
  }
  return result;
};

const processModelData = async (modelData: ModelData) => {
  await waitForInitialization();
  console.debug("Processing modelData", modelData);
  const result = await replicadModelDataOf(modelData);
  return asResult(result.map((it) => it.model));
};

const downloadStl = async (modelData: ModelData) => {
  await waitForInitialization();
  const result = await replicadModelDataOf(modelData);
  return result.map((it) => ({ name: it.name, blob: it.model.blobSTL({ binary: true }) }));
};

const downloadStep = async (modelData: ModelData) => {
  await waitForInitialization();
  const result = await replicadModelDataOf(modelData);
  return result.map((it) => ({ name: it.name, blob: it.model.blobSTEP() }));
};

export type ExportedFile = { name: string; blob: Blob };

// Gap between drawers when several are put in one STEP file.
const DRAWER_GAP = 50;

const drawerSpanOf = (job: ExportJob) => {
  const drawer = job.data.items[0] as Item & Drawer;
  const { xCount, gridSize, drawerWidth = 0 } = drawer.params;
  return Math.max(drawerWidth, xCount * gridSize);
};

// Builds every part of the given drawers: one file per part, or (STEP only)
// one file holding them all as named bodies, drawers side by side along X.
const exportParts = async (
  jobs: ExportJob[],
  format: ExportFormat,
  singleFile: boolean
): Promise<ExportedFile[]> => {
  await waitForInitialization();
  const files: ExportedFile[] = [];
  const bodies: { shape: Shape3D; name: string }[] = [];
  let offsetX = 0;
  for (const job of jobs) {
    const parts = namedPartsOf(job.data);
    parts.forEach(({ name: partName, model: part }) => {
      const name = `${job.drawerName} - ${partName}`;
      if (singleFile) {
        bodies.push({ shape: (part as Shape3D).translate([offsetX, 0, 0]) as Shape3D, name });
      } else {
        const blob =
          format == "stl" ? part.blobSTL({ binary: true }) : part.blobSTEP();
        files.push({ name, blob });
      }
    });
    offsetX += drawerSpanOf(job) + DRAWER_GAP;
  }
  if (singleFile) {
    // exportSTEP's AssemblyExporter extends WrappingObj. replicad is shared with
    // the main bundle, and webpack's per-runtime export pruning drops
    // WrappingObj from this worker unless the worker uses it itself, which
    // leaves `class extends null` in production builds.
    if (typeof WrappingObj != "function") throw new Error("STEP export is not available");
    return [{ name: "all", blob: exportSTEP(bodies) }];
  }
  return files;
};

Comlink.expose({ processModelData, processItem, processPocketPreview, downloadStl, downloadStep, exportParts });
