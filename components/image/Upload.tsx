"use client";

import React from "react";
import ImageUpload from "./ImageUpload";
import PhotoUpload from "./PhotoCapture";
import { Context, useDetails } from "@/context/DetailsContext";
import { useRouter } from "next/navigation";
import getImageData, { scaleImage } from "@/lib/utils/ImageData";
import { useLoading } from "@/context/LoadingContext";
import useNavigationHistory from "@/context/NavigationHistory";
import { useIndexedDB } from "react-indexed-db-hook";
import { encodeImageDataToPngBuffer } from "@/lib/utils/ImagePng";
import { withBasePath } from "@/lib/utils/BasePath";
import Link from "next/link";
import { defaultSettings } from "@/lib/opencv/Settings";
import StepName from "@/lib/opencv/processor/steps/StepName";
import Orientation from "@/lib/Orientation";
import Details from "@/lib/Details";

import { SAMPLE_PHOTO } from "@/lib/SampleTool";
const SAMPLE_DETAILS: Details = {
  name: "Sample pliers",
  orientation: Orientation.PORTRAIT,
  width: 215.9,
  height: 279.4,
  thickness: 15,
  sample: true,
};

const sampleSettings = () => {
  const settings = defaultSettings();
  settings[StepName.INPUT] = {
    ...settings[StepName.INPUT],
    tracedLine: true,
    skipPaperDetection: false,
  };
  settings[StepName.EXTRACT_PAPER] = {
    ...settings[StepName.EXTRACT_PAPER],
    paperSettings: {
      width: 215.9,
      height: 279.4,
      orientation: Orientation.PORTRAIT,
    },
  };
  return settings;
};

type Props = {
  dictionary: any;
  // "button": just the Add tool from image button (Tools page toolbar);
  // "links": the sample photo and calibration sheet links under it.
  variant?: "full" | "button" | "links";
  returnTo?: string;
};

const Upload = ({ dictionary, variant = "full", returnTo = "/" }: Props) => {
  const { add: addFile } = useIndexedDB("files");
  const { addHistory } = useNavigationHistory();
  const { setLoading } = useLoading();
  const { setDetailsContext, setContextImagePng } = useDetails();
  const router = useRouter();
  router.prefetch("/details");

  const onFileUpload = async (event: any) => {
    const file = event.target.files[0];
    if (file) await loadPhoto(file);
  };

  // The bundled sample: a hand-traced pair of pliers on US Letter paper.
  const loadSample = async () => {
    setLoading(true);
    try {
      const response = await fetch(withBasePath(SAMPLE_PHOTO));
      const blob = await response.blob();
      const file = new File([blob], "sample-traced-pliers.jpg", {
        type: "image/jpeg",
      });
      await loadPhoto(file, true);
    } catch (e) {
      setLoading(false);
      console.warn("Could not load the sample photo", e);
    }
  };

  const loadPhoto = async (file: File, sample = false) => {
    setLoading(true);
    const fileId = await addFile({ blob: file });
    const thumbnailId = await addFile({ blob: await scaleImage(file) });
    const imageData = await getImageData(file);
    setContextImagePng(await encodeImageDataToPngBuffer(imageData));
    setDetailsContext((context: Context) => {
      return {
        details: sample ? SAMPLE_DETAILS : context?.details,
        addDate: new Date(),
        contours: [],
        settings: sample ? sampleSettings() : context?.settings,
        imageFile: fileId,
        thumbnail: thumbnailId,
      };
    });

    addHistory(returnTo);
    router.push("/details");
  };

  if (variant == "button") {
    return (
      <label
        id="add-tool-from-image"
        className="h-9 px-3 rounded-md border-2 border-black dark:border-white text-sm font-semibold whitespace-nowrap flex items-center cursor-pointer"
        title="Trace a tool from a photo of its outline on paper"
      >
        <input
          id="upload"
          type="file"
          accept="image/*"
          className="hidden"
          onChange={onFileUpload}
        ></input>
        Add tool from image
      </label>
    );
  }

  const links = (
    <div className="w-full mt-3 flex flex-col items-center gap-1 text-sm">
      <button
        id="try-sample-photo"
        type="button"
        className="underline"
        onClick={loadSample}
      >
        No photo yet? Try a sample photo of traced pliers
      </button>
      <span className="opacity-80">
        Tool bigger than a sheet of paper?{" "}
        <Link className="underline" href="/calibration-sheet" target="_blank">
          {dictionary.details?.printCalibrationSheet ?? "Print a calibration sheet"}
        </Link>
      </span>
    </div>
  );
  if (variant == "links") return links;

  return (
    <>
      <div className="w-full flex flex-col xl:flex-row">
        <PhotoUpload
          className="mt-4 xl:hidden max-w-[50vh] mx-auto"
          id="camera"
          onChange={onFileUpload}
        >
          {dictionary.capturePhoto}
        </PhotoUpload>
        <ImageUpload
          className="mt-4 max-w-[50vh] mx-auto"
          id="upload"
          onChange={onFileUpload}
        >
          {dictionary.uploadPicture}
        </ImageUpload>
      </div>
      {links}
    </>
  );
};

export default Upload;
