"use client";

import { Dictionary } from "@/app/dictionaries";
import Button from "@/components/Button";
import React, { useCallback } from "react";
import { useModelDataContext } from "../../ModelDataContext";
import { Tooltip } from "react-tooltip";
import { useModelLoadingIndicatorContext } from "../../cache/ModelLoadingIndicatorContext";
import { useErrorModal } from "@/components/error/ErrorContext";
import { useResultContext } from "./ResultContext";
import { useModelContext } from "@/components/editor/ModelContext";
import exportNameOf from "@/lib/utils/ExportName";
import downloadModelBlobs from "@/lib/export/ModelBlobs";
import { useActiveCanvas } from "../../ActiveCanvas";
import { partNamesOf } from "@/lib/replicad/PartNames";

type Props = {
  dictionary: Dictionary;
};

const ResultToolbar = ({ dictionary }: Props) => {
  const { model } = useModelContext();
  // Exports the canvas on screen, one file per printed part.
  const { canvasData: modelData, canvas, canvases } = useActiveCanvas();
  const { setIsLoading } = useModelLoadingIndicatorContext();
  const { showError } = useErrorModal();
  const { api } = useResultContext();

  const getExportName = useCallback(() => {
    const name = canvases.length > 1 && canvas ? `${model.name} ${canvas.name}` : model.name;
    return exportNameOf(name);
  }, [model.name, canvas, canvases.length]);

  const onStlDownload = useCallback(() => {
    setIsLoading(true);
    api?.downloadStl(modelData).then(
      (blobs) => {
        downloadModelBlobs(blobs, getExportName(), "stl", partNamesOf(modelData))
        setIsLoading(false);
      },
      (error) => {
        showError(error);
        setIsLoading(false);
      }
    );
  }, [api, getExportName, modelData, setIsLoading, showError]);

  const onStepDownload = useCallback(() => {
    setIsLoading(true);
    api?.downloadStep(modelData).then(
      (blobs) => {
        downloadModelBlobs(blobs, getExportName(), "step", partNamesOf(modelData))
        setIsLoading(false);
      },
      (error) => {
        showError(error);
        setIsLoading(false);
      }
    );
  }, [api, getExportName, modelData, setIsLoading, showError]);

  return (
    <>
      <div className="flex flex-row items-center gap-2">
        <span className="text-sm opacity-70 mr-2">
          <b>{canvas?.name}</b>: one file per organizer, split piece and baseplate piece.
        </span>
        <Button
          id="download-stl-model"
          size="medium"
          className="px-4"
          onClick={() => onStlDownload()}
        >
          <span>Download STL</span>
          <Tooltip anchorSelect={"#download-stl-model"} place="top">
            Download STL Model
          </Tooltip>
        </Button>
        <Button
          id="download-step-model"
          size="medium"
          className="px-4"
          onClick={() => onStepDownload()}
        >
          <span>Download STEP</span>
          <Tooltip anchorSelect={"#download-step-model"} place="top">
            Download STEP Model
          </Tooltip>
        </Button>
      </div>
    </>
  );
};

export default ResultToolbar;
