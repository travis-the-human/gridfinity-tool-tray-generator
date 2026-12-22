"use client";

import React, { useMemo, useState } from "react";
import Modal from "@/components/Modal";
import { useEditorContext } from "../EditorContext";
import { useModelDataContext } from "../ModelDataContext";
import { useModelContext } from "../ModelContext";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import {
  ExportFormat,
  exportPartCount,
  itemExportJobs,
  projectExportJobs,
} from "@/lib/export/ProjectExport";
import newWorkerInstance from "../ReplicadWorker";
import { downloadFile } from "@/lib/utils/Download";
import exportNameOf from "@/lib/utils/ExportName";
import ItemType from "@/lib/replicad/model/ItemType";
import JsZip from "jszip";

const safeName = (value: string) => value.replace(/[\\/:*?"<>|]+/g, "_").trim();

const ExportDialog = () => {
  const { exportRequest, setExportRequest } = useEditorContext();
  const { modelData } = useModelDataContext();
  const { model } = useModelContext();
  const [format, setFormat] = useState<ExportFormat>("stl");
  const [singleStep, setSingleStep] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const item = exportRequest?.itemId
    ? forModelData(modelData).findById(exportRequest.itemId)
    : undefined;
  const jobs = useMemo(() => {
    if (!exportRequest) return [];
    return exportRequest.itemId
      ? itemExportJobs(modelData, exportRequest.itemId)
      : projectExportJobs(modelData);
  }, [exportRequest, modelData]);

  if (!exportRequest) return null;

  const partCount = exportPartCount(jobs);
  const projectName = model.name || "Project";
  const scopeName = !item
    ? `the whole project (${jobs.length} drawer${jobs.length == 1 ? "" : "s"})`
    : item.type == ItemType.Drawer
    ? `drawer "${item.name}"`
    : item.type == ItemType.Contour
    ? `the organizer holding "${item.name}"`
    : `"${item.name}"`;
  // One STEP file makes sense for a set of parts: a project or a drawer.
  const canSingleStep =
    format == "step" && partCount > 1 && (!item || item.type == ItemType.Drawer);
  const single = canSingleStep && singleStep;
  const baseName = exportNameOf(
    item && item.type == ItemType.Drawer ? `${projectName} ${item.name}` : projectName
  );

  const close = () => {
    if (busy) return;
    setError(undefined);
    setExportRequest(undefined);
  };

  const runExport = async () => {
    setBusy(true);
    setError(undefined);
    const { api, worker } = newWorkerInstance();
    try {
      const files = await api.exportParts(jobs, format, single);
      if (files.length == 1) {
        const name = single ? baseName : exportNameOf(`${projectName} ${files[0].name}`);
        downloadFile(files[0].blob, `${name}.${format}`);
      } else {
        const zip = new JsZip();
        const used = new Set<string>();
        files.forEach((file) => {
          let name = safeName(file.name);
          for (let i = 2; used.has(name); i++) name = `${safeName(file.name)} (${i})`;
          used.add(name);
          zip.file(`${name}.${format}`, file.blob);
        });
        downloadFile(await zip.generateAsync({ type: "blob" }), `${baseName}_${format}.zip`);
      }
      setExportRequest(undefined);
    } catch (e: any) {
      setError(e?.message ?? String(e));
    } finally {
      worker.terminate();
      setBusy(false);
    }
  };

  return (
    <Modal isOpen={true} onClose={close}>
      <div id="export-dialog" className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Export {scopeName}</h2>
        {partCount == 0 ? (
          <p className="text-sm">
            There is nothing to print here yet: add an organizer, an empty bin
            or a baseplate first.
          </p>
        ) : (
          <>
            <p id="export-summary" className="text-sm">
              {partCount} printable part{partCount == 1 ? "" : "s"}: every
              organizer, split piece and baseplate piece, plus the clips and biscuits that join split pieces.
            </p>
            <fieldset className="flex flex-col gap-1 text-sm">
              <label className="flex flex-row items-center gap-2">
                <input
                  type="radio"
                  name="export-format"
                  id="export-format-stl"
                  checked={format == "stl"}
                  onChange={() => setFormat("stl")}
                />
                <span>
                  <b>STL</b>: for your slicer, one file per part
                </span>
              </label>
              <label className="flex flex-row items-center gap-2">
                <input
                  type="radio"
                  name="export-format"
                  id="export-format-step"
                  checked={format == "step"}
                  onChange={() => setFormat("step")}
                />
                <span>
                  <b>STEP</b>: for CAD programs
                </span>
              </label>
            </fieldset>
            {canSingleStep && (
              <label className="flex flex-row items-center gap-2 text-sm ml-6">
                <input
                  type="checkbox"
                  id="export-single-step"
                  checked={singleStep}
                  onChange={(e) => setSingleStep(e.target.checked)}
                />
                <span>
                  Everything in <b>one STEP file</b> (each part a separate body,
                  in its place in the drawer)
                </span>
              </label>
            )}
            <p className="text-xs opacity-70">
              {single || partCount == 1
                ? "You'll get one file."
                : `You'll get a zip file with ${partCount} files, named by drawer and part.`}{" "}
              Building the models can take a little while for large projects.
            </p>
          </>
        )}
        {error && (
          <p id="export-error" className="text-sm text-red">
            Export failed: {error}
          </p>
        )}
        <div className="flex flex-row gap-2 justify-end">
          <button
            type="button"
            className="px-4 py-2 rounded-md border-2 border-black dark:border-white font-semibold"
            onClick={close}
            disabled={busy}
          >
            Cancel
          </button>
          <button
            id="export-run"
            type="button"
            className="px-4 py-2 rounded-md bg-black text-white dark:bg-white dark:text-black font-semibold disabled:opacity-50"
            onClick={runExport}
            disabled={busy || partCount == 0}
          >
            {busy ? "Building models…" : "Export"}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default ExportDialog;
