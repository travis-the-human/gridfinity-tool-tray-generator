"use client";

import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
  useEffect,
  useCallback,
} from "react";
import { useIndexedDB } from "react-indexed-db-hook";
import { Context } from "@/context/DetailsContext";

type ContourCacheContextType = {
  items: Context[];
  refresh: () => void;
};

const ContourCacheContext = createContext<ContourCacheContextType | undefined>(
  undefined
);

// This checks if contour has outlines defined and if there isn't old list of just contourPoints
const hasContourOutline = (context: Context): boolean => {
  if (context.contours && context.contours.length > 0) {
    const contour = context.contours[0];
    return !!contour?.outline;
  }
  return false;
};

export const ContourCacheProvider = ({ children }: { children: ReactNode }) => {
  const { getAll } = useIndexedDB("details");
  const [items, setItems] = useState<Context[]>([]);

  const refresh = useCallback(() => {
    getAll().then((allContexts: Context[]) => {
      if (allContexts && allContexts.length > 0) {
        const filteredItems = allContexts.filter((it) => hasContourOutline(it));
        setItems(filteredItems.toReversed());
      }
    });
  }, [getAll]);

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <ContourCacheContext.Provider
      value={{
        items,
        refresh,
      }}
    >
      {children}
    </ContourCacheContext.Provider>
  );
};

export const useContourCacheContext = (): ContourCacheContextType => {
  const context = useContext(ContourCacheContext);
  if (context === undefined) {
    throw new Error(
      "useContourCacheContext must be used within an ContourCacheProvider"
    );
  }
  return context;
};
