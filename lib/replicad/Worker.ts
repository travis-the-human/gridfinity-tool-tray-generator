import ModelData from "./model/ModelData";
import * as Comlink from "comlink";
import { namedPartsOf, NamedPart } from "./ModelProcessor";
import Item from "./model/Item";
import ItemType from "./model/ItemType";
import PrimitiveType from "./model/item/PrimitiveType";
import ReplicadModelData from "./draw/ReplicadModelData";
import { drawItem } from "./draw/Draw";
import { v4 as randomUUID } from "uuid";
import { waitForInitialization } from "./WorkerInitialization";
import ReplicadResult from "./WorkerResult";
import { exportSTEP, makeBox, Shape3D, WrappingObj } from "replicad";
import * as Replicad from "replicad";
import Contour from "./model/item/contour/Contour";
import { drawCutout } from "./draw/Cutout";
import { defaultCutoutParams } from "./model/item/contour/CutoutParams";
import Drawer from "./model/item/drawer/Drawer";
import { ExportFormat, ExportJob, ExportOptions } from "../export/ProjectExport";
import { threeMfOf, ThreeMfPart } from "../export/ThreeMf";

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

  // Cutting tools reach a little above the organizer's top so they cut cleanly;
  // the editor shows them only up to the top, where the pocket really ends,
  // or their widening lead-in chamfers look wider than they are.
  let shape = drawItem(item) as Shape3D;
  const topOf = (): number | undefined => {
    if (item.type == ItemType.Contour) return 0;
    if (item.type == ItemType.Primitive && (item as any).params?.type == PrimitiveType.BOX && ((item as any).params.chamfer ?? 0) > 0) {
      return (item as any).params.height;
    }
    return undefined;
  };
  const top = topOf();
  if (top != undefined) {
    const span = 100000;
    shape = shape.intersect(makeBox([-span, -span, -span], [span, span, top])) as Shape3D;
  }
  return asResult([shape]);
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
  // Stacked organizers shown at their height in the drawer.
  const shown = result.map((it) => (it.lift ? (it.model as Shape3D).translate([0, 0, it.lift]) : it.model));
  return { ...asResult(shown), colors: result.map((it) => it.color) };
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
const MESH_TOLERANCE = { tolerance: 0.01, angularTolerance: 0.1 };

const export3mf = async (jobs: ExportJob[], options: ExportOptions): Promise<ExportedFile[]> => {
  const parts: ThreeMfPart[] = [];
  for (const job of jobs) {
    const named = namedPartsOf(job.data);
    const byName = new Map<string, ThreeMfPart>();
    const bodyOf = (part: NamedPart) => ({
      name: `${job.drawerName} - ${part.name}`,
      color: part.color,
      mesh: (part.model as Shape3D).mesh(MESH_TOLERANCE),
    });
    named
      .filter((it) => !it.attachTo)
      .forEach((part) => {
        const entry = { name: `${job.drawerName} - ${part.name}`, bodies: [bodyOf(part)] };
        byName.set(part.name, entry);
        parts.push(entry);
      });
    named
      .filter((it) => it.attachTo)
      .forEach((part) => {
        const owner = byName.get(part.attachTo!);
        if (owner) owner.bodies.push(bodyOf(part));
        else parts.push({ name: `${job.drawerName} - ${part.name}`, bodies: [bodyOf(part)] });
      });
  }
  const plate = { width: options.plateWidth ?? 256, depth: options.plateDepth ?? 256 };
  const { blob } = await threeMfOf(parts, plate, options.title ?? "Gridfinity");
  return [{ name: "all", blob }];
};

const exportParts = async (
  jobs: ExportJob[],
  format: ExportFormat,
  singleFile: boolean,
  options: ExportOptions = {}
): Promise<ExportedFile[]> => {
  await waitForInitialization();
  if (format == "3mf") return export3mf(jobs, options);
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

// replicad is shared with the main bundle, and webpack's per-runtime export
// pruning has dropped functions the worker reaches through other modules
// (WrappingObj, makeCompound), failing only in production builds. Using the
// whole namespace here keeps every export.
(self as unknown as { replicadExports: number }).replicadExports = Object.keys(Replicad).length;

Comlink.expose({ processModelData, processItem, processPocketPreview, downloadStl, downloadStep, exportParts });
