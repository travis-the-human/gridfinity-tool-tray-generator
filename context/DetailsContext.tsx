"use client";

import Details from "@/lib/Details";
import Settings from "@/lib/opencv/Settings";
import {
  createContext,
  useState,
  useContext,
  ReactNode,
  SetStateAction,
  Dispatch,
  useEffect,
} from "react";
import { useIndexedDB } from "react-indexed-db-hook";
import ContourPoints, {
  ContourOutline,
  modifyContourList,
} from "@/lib/data/contour/ContourPoints";
import { useSearchParams } from "next/navigation";
import SavedFile from "@/lib/SavedFile";
import { paperDimensionsOfDetailsContext } from "@/lib/opencv/PaperSettings";

const DetailsContext = createContext<any>(null);

type Props = {
  children: ReactNode;
};

export type Context = {
  id?: number;
  imageFile: number;
  details: Details;
  contours: ContourOutline[];
  settings: Settings;
  addDate: Date;
  paperImage?: number;
  thumbnail?: number;
};

export const contourOutlineOf = (context: Context, contourIndex: number) => {
  const index =
    contourIndex >= context.contours.length
      ? context.contours.length - 1
      : contourIndex;
  return context.contours[index];
};

export const centerPoints = (
  context: Context,
  contourPoints: ContourPoints[]
): ContourPoints[] => {
  const paperDimensions = paperDimensionsOfDetailsContext(context);
  if (contourPoints && contourPoints.length > 0) {
    const contours =
      modifyContourList(contourPoints).centerPoints(paperDimensions);
    return modifyContourList(contours).flipYPoints();
  }
  return [];
};

const DetailsProvider = ({ children }: Props) => {
  const [detailsContext, setDetailsContext] = useState<Context>();
  const [contextImagePng, setContextImagePng] = useState<ArrayBuffer>();
  const { getAll, getByID } = useIndexedDB("details");
  const { getByID: getFileById } = useIndexedDB("files");
  const searchParams = useSearchParams();

  useEffect(() => {
    const urlId = searchParams.get("id");
    if (urlId) {
      const id = Number.parseInt(urlId);
      if (detailsContext?.id != id) {
        getByID(id).then((dbModel: Context) => {
          if (dbModel) {
            getFileById(dbModel.imageFile).then((savedFile?: SavedFile) => {
              if (!savedFile?.blob) {
                console.warn(`Contour ${id} has no saved image (file ${dbModel.imageFile}); not loading it.`);
                return;
              }
              savedFile.blob.arrayBuffer().then((buffer) => {
                setDetailsContext(dbModel);
                setContextImagePng(buffer);
              });
            });
          }
        });
      }
    } else {
      if (!detailsContext) {
        getAll().then((allContexts: Context[]) => {
          if (allContexts && allContexts.length > 0) {
            // Load the newest contour whose image still exists. A contour
            // whose image file is missing is skipped instead of crashing.
            const loadNewest = async () => {
              for (let i = allContexts.length - 1; i >= 0; i--) {
                const candidate = allContexts[i];
                if (candidate.imageFile === undefined || candidate.imageFile === null) continue;
                const savedFile: SavedFile | undefined = await getFileById(candidate.imageFile);
                if (!savedFile?.blob) {
                  console.warn(`Contour ${candidate.id} has no saved image (file ${candidate.imageFile}); skipping it.`);
                  continue;
                }
                const buffer = await savedFile.blob.arrayBuffer();
                setDetailsContext(candidate);
                setContextImagePng(buffer);
                return;
              }
            };
            loadNewest().catch((e) => console.warn("Could not load the last contour", e));
          }
        });
      }
    }
  }, [getAll, getByID, detailsContext, searchParams, getFileById]);

  return (
    <DetailsContext.Provider
      value={{
        detailsContext,
        setDetailsContext,
        contextImagePng,
        setContextImagePng,
      }}
    >
      {children}
    </DetailsContext.Provider>
  );
};

export const useDetails = (): {
  detailsContext: Context;
  setDetailsContext: Dispatch<SetStateAction<Context>>;
  contextImagePng: ArrayBuffer;
  setContextImagePng: Dispatch<SetStateAction<ArrayBuffer>>;
} => useContext(DetailsContext);

export default DetailsProvider;
