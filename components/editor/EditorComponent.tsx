"use client";

import { Dictionary } from "@/app/dictionaries";
import React, { useRef } from "react";
import { Object3D, Vector3 } from "three";
import ThreeJsEnvironment from "./scene/ThreeJsEnvironment";
import EditorMode from "./mode/EditorMode";
import ResultMode from "./mode/result/ResultMode";
import EditMode from "./mode/edit/EditMode";
import ContourMode from "./mode/contour/ContourMode";
import { useEditorContext } from "./EditorContext";
import UndoButton from "./ui/canvas/UndoButton";
import RedoButton from "./ui/canvas/RedoButton";
import ModelName from "./ui/ModelName";
import ExportDialog from "./export/ExportDialog";
import CutoutPickHandler from "./mode/edit/ui/CutoutPickHandler";
import SaveModel from "./ui/SaveModel";
import WireframeButton from "./ui/canvas/WireframeButton";
import ZoomAllButton from "./ui/canvas/ZoomAllButton";
import RenderButton from "./ui/RenderButton";
import LoadingIndicator from "./ui/canvas/LoadingIndicator";
import { useModelContext } from "./ModelContext";
import DuplicateModel from "./ui/DuplicateModel";
import NewDrawerDialog from "./ui/NewDrawerDialog";
import { useActiveDrawerSync } from "./ActiveDrawer";

type Props = {
  dictionary: Dictionary;
};

// Desktop layout: item tree | viewport, with the action bar and the
// properties of the selected item stacked under the viewport. The viewport
// takes all remaining height.
const EditorComponent = ({ dictionary }: Props) => {
  Object3D.DEFAULT_UP = new Vector3(0, 0, 1);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const { editorMode, setExportRequest } = useEditorContext();
  const { model } = useModelContext();
  useActiveDrawerSync();

  const editorModes = {
    [EditorMode.EDIT]: EditMode({
      dictionary,
    }),
    [EditorMode.RESULT]: ResultMode({
      dictionary,
    }),
    [EditorMode.CONTOUR_EDIT]: ContourMode({
      dictionary,
    }),
  };

  const currentEditorMode = editorModes[editorMode];
  const { sidebar, actions, properties } = currentEditorMode;

  const content = (
    <div className="flex flex-col gap-2 h-[calc(100vh-4rem)] min-h-[36rem]">
      <NewDrawerDialog></NewDrawerDialog>
      <ExportDialog></ExportDialog>
      <CutoutPickHandler></CutoutPickHandler>
      <div className="flex flex-row items-center gap-2 shrink-0">
        <ModelName dictionary={dictionary}></ModelName>
        <div className="ml-auto flex flex-row items-center gap-2">
          {model.id && (
            <DuplicateModel dictionary={dictionary} canvasRef={canvasRef} />
          )}
          {editorMode != EditorMode.CONTOUR_EDIT && (
            <RenderButton dictionary={dictionary}></RenderButton>
          )}
          <SaveModel dictionary={dictionary} canvasRef={canvasRef}></SaveModel>
        </div>
      </div>

      {/* Tree | 3D view | properties on wide screens; below the view on narrow ones. */}
      <div
        className={
          "grid gap-2 flex-1 min-h-0 " +
          (sidebar
            ? "grid-cols-[16rem_minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto] xl:grid-cols-[16rem_minmax(0,1fr)_24rem] xl:grid-rows-[minmax(0,1fr)]"
            : "grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto] xl:grid-cols-[minmax(0,1fr)_24rem] xl:grid-rows-[minmax(0,1fr)]")
        }
      >
        {sidebar && (
          <aside
            id="editor-sidebar"
            className="row-span-2 xl:row-span-1 overflow-auto border border-black/20 dark:border-white/30 rounded-md"
          >
            {sidebar()}
          </aside>
        )}

        <section className="flex flex-col gap-2 min-w-0 min-h-0">
          <div
            id="editor-viewport"
            className="relative flex-1 min-h-[45vh] border border-black/20 dark:border-white/30 rounded-md overflow-hidden"
          >
            <div className="absolute z-10 top-0 left-0 flex flex-col gap-1">
              <div className="flex flex-row">
                <UndoButton></UndoButton>
                <RedoButton></RedoButton>
              </div>
              <WireframeButton></WireframeButton>
              <ZoomAllButton></ZoomAllButton>
              <LoadingIndicator></LoadingIndicator>
            </div>
            <ThreeJsEnvironment dictionary={dictionary} ref={canvasRef}>
              {currentEditorMode ? currentEditorMode.view() : null}
            </ThreeJsEnvironment>
          </div>

          {actions && (
            <div id="editor-actions" className="shrink-0">
              {actions()}
            </div>
          )}
        </section>

        <div
          id="editor-properties"
          className={
            "min-w-0 max-h-[34vh] overflow-auto empty:hidden xl:max-h-none xl:border xl:border-black/20 xl:dark:border-white/30 xl:rounded-md xl:p-2 " +
            (sidebar ? "col-start-2 row-start-2 xl:col-start-3 xl:row-start-1" : "col-start-1 row-start-2 xl:col-start-2 xl:row-start-1")
          }
        >
          {properties ? properties() : currentEditorMode.toolbar()}
        </div>
      </div>
    </div>
  );

  return currentEditorMode.contextProvider(content);
};

export default EditorComponent;
