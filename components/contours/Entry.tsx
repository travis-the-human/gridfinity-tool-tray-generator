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
import { rangeAlong } from "@/lib/data/contour/ToolZones";

type Props = {
  context: Context;
  dictionary: Dictionary;
  onDelete: () => void;
};

// Length × width of a tool's outline: along its saved tool axis, else its
// bounding box with the longer side first.
const toolSizeOf = (context: Context) => {
  const rings = (context.contours ?? []).map((it) => it.outline?.points ?? []).filter((it) => it.length >= 3);
  if (rings.length == 0) return undefined;
  const angle = context.zones?.angle;
  if (angle != undefined) {
    const length = rangeAlong(rings, angle).length;
    const width = rangeAlong(rings, angle + 90).length;
    return { length: Math.max(length, width), width: Math.min(length, width) };
  }
  const bounds = outlineBoundsOf(context.contours ?? [])!;
  return { length: Math.max(bounds.width, bounds.height), width: Math.min(bounds.width, bounds.height) };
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
      addHistory("/tools");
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
    addHistory("/tools");
    router.push("/tool-details" + "?" + idQuery(context.id!.toString()));
  };

  const openDepths = () => {
    addHistory("/tools");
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
  const inches = (mm: number) => (mm / 25.4).toFixed(2);
  const size = toolSizeOf(context);
  const height = context.details?.thickness && context.details.thickness > 0 ? context.details.thickness : undefined;
  const mmNumbers = size ? [size.length, size.width, ...(height ? [height] : [])] : [];
  const sizeText = size
    ? `${mmNumbers.map((it) => it.toFixed(0)).join(" × ")} mm (${mmNumbers.map(inches).join(" × ")} in)`
    : "";
  const depths = context.zones?.depths ?? [];
  const pocket = depths.length > 0 ? Math.max(...depths) : context.details?.pocketDepth;
  const depthText = pocket && pocket != height ? `pocket ${+pocket.toFixed(1)} mm (${inches(pocket)} in) deep` : "";
  const buttonClass = "w-auto";
  return (
    <div className="tool-entry row w-full">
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
