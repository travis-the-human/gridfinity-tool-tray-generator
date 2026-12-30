"use client";

import Item from "@/lib/replicad/model/Item";
import Contour from "@/lib/replicad/model/item/contour/Contour";
import ModelData from "@/lib/replicad/model/ModelData";
import ReplicadResult from "@/lib/replicad/WorkerResult";
import * as Comlink from "comlink";
import * as Replicad from "replicad";

// The worker shares the replicad module with this bundle; keeping every export
// used here too stops production builds from pruning ones only the worker
// calls (makeCompound, WrappingObj went missing before).
if (typeof window != "undefined") (window as unknown as { replicadExports: number }).replicadExports = Object.keys(Replicad).length;
import { ExportFormat, ExportOptions, ExportJob } from "@/lib/export/ProjectExport";
import type { ExportedFile } from "@/lib/replicad/Worker";

export interface WorkerApi {
  processModelData: (modelData: ModelData) => Promise<ReplicadResult>;
  processItem: (item: Item) => Promise<ReplicadResult>;
  processPocketPreview: (item: Item & Contour) => Promise<ReplicadResult>;
  downloadStl: (modelData: ModelData) => Promise<ExportedFile[]>;
  downloadStep: (modelData: ModelData) => Promise<ExportedFile[]>;
  exportParts: (
    jobs: ExportJob[],
    format: ExportFormat,
    singleFile: boolean,
    options?: ExportOptions
  ) => Promise<ExportedFile[]>;
  [Comlink.releaseProxy]: () => void;
}

export const newWorkerInstance = () => {
  const workerInstance = new Worker(
    new URL("@/lib/replicad/Worker.ts", import.meta.url)
  );
  const api = Comlink.wrap<WorkerApi>(workerInstance);
  return {api, worker: workerInstance};
};



export default newWorkerInstance;
