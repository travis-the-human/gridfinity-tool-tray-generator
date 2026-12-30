"use client";

import { Dictionary } from "@/app/dictionaries";
import { Context, useDetails } from "@/context/DetailsContext";
import React from "react";
import OutlinePreview, { outlineBoundsOf } from "./OutlinePreview";
import Button from "../Button";
import { useRouter } from "next/navigation";
import { useIndexedDB } from "react-indexed-db-hook";
import useNavigationHistory from "@/context/NavigationHistory";
import { idQuery } from "@/lib/utils/UrlParams";
import ExportDropdown from "./ExportDropdown";
import SavedFile from "@/lib/SavedFile";
import getImageData from "@/lib/utils/ImageData";
import { useLoading } from "@/context/LoadingContext";
import { encodeImageDataToPngBuffer } from "@/lib/utils/ImagePng";

type Props = {
  context: Context;
  dictionary: Dictionary;
  onDelete: () => void;
};

const Entry = ({ context, dictionary, onDelete }: Props) => {
  const router = useRouter();
  const { addHistory } = useNavigationHistory();
  const { deleteRecord } = useIndexedDB("details");
  const { getByID: getFileById, deleteRecord: deleteFile } =
    useIndexedDB("files");
  const { setDetailsContext, setContextImagePng } = useDetails();
  const { setLoading } = useLoading();

  const openSettings = async () => {
    if (context.measured || context.imageFile === undefined) {
      addHistory("/contours");
      router.push("/measured-tool" + "?" + idQuery(context.id!.toString()));
      return;
    }
    setLoading(true);
    const savedFile = await getFileById(context.imageFile);
    if (!savedFile?.blob) {
      setLoading(false);
      console.warn(`Contour ${context.id} has no saved image (file ${context.imageFile}).`);
      return;
    }
    const imageData = await getImageData(savedFile.blob);
    setDetailsContext(context);
    setContextImagePng(await encodeImageDataToPngBuffer(imageData));
    addHistory("/contours");
    router.push("/calibration" + "?" + idQuery(context.id!.toString()));
  };

  const openDepths = () => {
    addHistory("/contours");
    router.push("/tool-depths" + "?" + idQuery(context.id!.toString()));
  };

  const deleteEntry = () => {
    if (context.paperImage) {
      deleteFile(context.paperImage).then(() => {});
    }
    if (context.thumbnail) {
      deleteFile(context.thumbnail).then(() => {});
    }
    if (context.imageFile) {
      deleteFile(context.imageFile).then(() => {});
    }
    deleteRecord(context.id!).then(() => onDelete());
  };

  const dateString = context.addDate?.toLocaleDateString();
  const bounds = outlineBoundsOf(context.contours ?? []);
  const inches = (mm: number) => (mm / 25.4).toFixed(2);
  const sizeText = bounds
    ? `${bounds.width.toFixed(0)} × ${bounds.height.toFixed(0)} mm (${inches(bounds.width)} × ${inches(bounds.height)} in)`
    : "";
  const thickness = context.details?.thickness;
  const depths = context.zones?.depths ?? [];
  const deepest = depths.length > 0 ? Math.max(...depths) : thickness;
  const depthText = [
    thickness ? `${thickness} mm (${inches(thickness)} in) tall` : "",
    deepest && deepest != thickness ? `pocket ${deepest} mm (${inches(deepest)} in) deep` : "",
  ]
    .filter(Boolean)
    .join(" · ");
  const buttonClass = "h-8 px-3 py-0 text-sm font-semibold w-auto";
  return (
    <div className="tool-entry flex flex-row items-center gap-3 border border-black/40 dark:border-white/40 rounded-xl px-3 py-2 w-full">
      <OutlinePreview
        contours={context.contours ?? []}
        className="w-16 h-16 shrink-0"
      ></OutlinePreview>
      <div className="grow min-w-0">
        <h2 className="font-semibold truncate">{context.details?.name || "(unnamed)"}</h2>
        <div className="text-sm opacity-70">
          {[sizeText, depthText, dateString].filter(Boolean).join(" · ")}
        </div>
      </div>
      <div className="flex flex-row gap-2 shrink-0 ml-auto">
        <Button onClick={openSettings} className={buttonClass} size="medium" style="secondary">
          <label className="cursor-pointer">{dictionary.contours.open}</label>
        </Button>
        <Button onClick={openDepths} className={buttonClass + " tool-depths-button"} size="medium" style="secondary">
          <label className="cursor-pointer">Depths</label>
        </Button>
        <ExportDropdown context={context} dictionary={dictionary}></ExportDropdown>
        <Button onClick={deleteEntry} className={buttonClass} size="medium" style="red">
          <label className="cursor-pointer">{dictionary.contours.delete}</label>
        </Button>
      </div>
    </div>
  );
};

export default Entry;
