"use client";

import { useCallback, useEffect, useRef } from "react";
import * as Comlink from "comlink";
import type { GridWorkerApi } from "./GridWorker";
import type { NormalizedGridDetection } from "./GridDetector";

// Twice the detector's working size: the worker then reduces it with area
// averaging, which keeps fine grid lines that a plain canvas resize loses
// in noisy photos, without copying a full 4K photo into the worker.
const MAX_SIZE = 3200;

const imageDataOf = async (blob: Blob): Promise<ImageData> => {
  const bitmap = await createImageBitmap(blob);
  const scale = Math.min(1, MAX_SIZE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return context.getImageData(0, 0, width, height);
};

const useGridDetection = () => {
  const workerRef = useRef<{ worker: Worker; api: Comlink.Remote<GridWorkerApi> }>();

  useEffect(() => {
    return () => {
      workerRef.current?.worker.terminate();
      workerRef.current = undefined;
    };
  }, []);

  return useCallback(async (blob: Blob): Promise<NormalizedGridDetection> => {
    if (!workerRef.current) {
      const worker = new Worker(new URL("./GridWorker.ts", import.meta.url));
      workerRef.current = { worker, api: Comlink.wrap<GridWorkerApi>(worker) };
    }
    const imageData = await imageDataOf(blob);
    return workerRef.current.api.detect(
      Comlink.transfer(imageData, [imageData.data.buffer])
    );
  }, []);
};

export default useGridDetection;
