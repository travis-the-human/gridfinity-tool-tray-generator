"use client";

import Upload from "../image/Upload";

import { Dictionary } from "@/app/dictionaries";
import { Context } from "@/context/DetailsContext";
import React, { ChangeEvent, useCallback, useEffect, useState } from "react";
import { useIndexedDB } from "react-indexed-db-hook";
import Entry from "./Entry";
import InputField from "../fields/InputField";
import { addSampleTool } from "@/lib/SampleTool";
import { useRouter } from "next/navigation";
import useNavigationHistory from "@/context/NavigationHistory";

type Props = {
  dictionary: Dictionary;
};

const ContoursList = ({ dictionary }: Props) => {
  const { getAll, add: addDetails } = useIndexedDB("details");
  const { add: addFile } = useIndexedDB("files");
  const [loaded, setLoaded] = useState(false);
  const [addingSample, setAddingSample] = useState(false);
  const [items, setItems] = useState<Context[]>([]);
  const [search, setSearch] = React.useState("");
  const router = useRouter();
  const { addHistory } = useNavigationHistory();

  const handleSearch = (event: ChangeEvent<HTMLInputElement>) => {
    setSearch(event.target.value);
  };

  const filter = (nodes: Context[]) => {
    return nodes.filter((it) => {
      const name = it.details?.name || "";
      return name.toLowerCase().includes(search.toLowerCase());
    });
  };

  const refreshData = useCallback(() => {
    getAll().then((allContexts: Context[]) => {
      setItems(allContexts ? allContexts.reverse() : []);
      setLoaded(true);
    });
  }, [getAll]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const addSample = async () => {
    setAddingSample(true);
    try {
      await addSampleTool(addFile, addDetails);
      refreshData();
    } catch (e) {
      console.warn("Could not add the sample tool", e);
    } finally {
      setAddingSample(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-2">
      <div className="flex flex-row flex-wrap items-end gap-3">
        <div className="grow">
          <InputField
            label={dictionary.contours.searchByName}
            name={"searchBy"}
            value={search}
            onChange={handleSearch}
          ></InputField>
        </div>
        <Upload dictionary={dictionary} variant="button" returnTo="/contours"></Upload>
        <button
          id="add-measured-tool"
          type="button"
          className="h-9 px-3 rounded-md border-2 border-black dark:border-white text-sm font-semibold whitespace-nowrap"
          onClick={() => {
            addHistory("/contours");
            router.push("/measured-tool");
          }}
          title="Make a tool from its measured size: a rectangle with rounded corners"
        >
          Add measured tool
        </button>
        <button
          id="add-sample-tool"
          type="button"
          className="h-9 px-3 rounded-md border-2 border-black dark:border-white text-sm font-semibold whitespace-nowrap disabled:opacity-50"
          onClick={addSample}
          disabled={addingSample}
          title="Add a ready-made outline of a pair of pliers, to try the organizer editor"
        >
          {addingSample ? "Adding…" : "Add sample tool"}
        </button>
      </div>
      <Upload dictionary={dictionary} variant="links" returnTo="/contours"></Upload>
      {loaded && items.length == 0 && (
        <p id="no-tools" className="mt-6 text-center opacity-80">
          No tools yet. Trace one on paper and use <b>Add tool from image</b>, add a
          measured tool (a rectangle you give the size of), or add the sample tool
          to try the organizer editor.
        </p>
      )}
      <div className="mt-4 flex flex-col gap-2">
        {filter(items).map((it) => {
          return (
            <div key={it.id}>
              <Entry
                context={it}
                dictionary={dictionary}
                onDelete={refreshData}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ContoursList;
