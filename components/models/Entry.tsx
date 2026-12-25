"use client";

import { Dictionary } from "@/app/dictionaries";
import React from "react";
import Button from "../Button";
import { useRouter } from "next/navigation";
import { useIndexedDB } from "react-indexed-db-hook";
import useNavigationHistory from "@/context/NavigationHistory";
import Model from "@/lib/Model";
import { idQuery } from "@/lib/utils/UrlParams";
import LazyLoadImage from "../image/lazy/LazyLoadedImage";
import { addCopyName } from "@/lib/utils/EntryDuplicateName";

type Props = {
  dictionary: Dictionary;
  model: Model;
  onDelete: () => void;
};

const Entry = ({ dictionary, model, onDelete }: Props) => {
  const router = useRouter();
  const { addHistory } = useNavigationHistory();
  const { getByID, add, deleteRecord } = useIndexedDB("models");
  const {
    deleteRecord: deleteFile,
    getByID: getFileById,
    add: addFile,
  } = useIndexedDB("files");

  const openModelEditor = () => {
    addHistory("/projects");
    router.push("/editor" + "?" + idQuery(model.id!.toString()));
  };

  const duplicateEntry = async () => {
    const dbEntry = (await getByID(model.id!)) as Model;
    const copyImage = async (imageId?: number) => {
      if (imageId) {
        const imageFile = await getFileById(imageId);
        delete imageFile.id;
        return await addFile(imageFile);
      }
    };
    const newEntry = {
      ...dbEntry,
      name: addCopyName(dbEntry.name),
      imageFile: await copyImage(dbEntry.imageFile),
    };
    delete newEntry.id;
    const newEntryId = await add(newEntry);
    addHistory("/projects");
    router.push("/editor" + "?" + idQuery(newEntryId.toString()));
  };

  const deleteEntry = () => {
    if (model.imageFile) {
      deleteFile(model.imageFile).then(() => {});
    }
    deleteRecord(model.id!).then(() => onDelete());
  };

  const dateString = model.addDate?.toLocaleDateString();
  const buttonClass = "h-8 px-3 py-0 text-sm font-semibold w-auto";
  const drawers = (model.modelData?.items ?? []).filter((it: any) => it.type == "drawer").length;
  return (
    <div className="project-entry flex flex-row items-center gap-3 border border-black/40 dark:border-white/40 rounded-xl px-3 py-2 w-full">
      <div className="w-16 h-16 shrink-0 overflow-hidden rounded">
        <LazyLoadImage imageId={model.imageFile}></LazyLoadImage>
      </div>
      <div className="grow min-w-0">
        <h2 className="font-semibold truncate">{model.name || "(unnamed)"}</h2>
        <div className="text-sm opacity-70">
          {[drawers > 0 ? `${drawers} drawer${drawers == 1 ? "" : "s"}` : "", dateString]
            .filter(Boolean)
            .join(" · ")}
        </div>
      </div>
      <div className="flex flex-row gap-2 shrink-0 ml-auto">
        <Button onClick={openModelEditor} className={buttonClass} size="medium" style="secondary">
          <label className="cursor-pointer">{dictionary.models.editor}</label>
        </Button>
        <Button onClick={duplicateEntry} className={buttonClass} size="medium" style="secondary">
          <label className="cursor-pointer">{dictionary.models.duplicate}</label>
        </Button>
        <Button onClick={deleteEntry} className={buttonClass} size="medium" style="red">
          <label className="cursor-pointer">{dictionary.models.delete}</label>
        </Button>
      </div>
    </div>
  );
};

export default Entry;
