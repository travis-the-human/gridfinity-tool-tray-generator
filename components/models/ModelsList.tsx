"use client";

import { Dictionary } from "@/app/dictionaries";
import React, { ChangeEvent, useCallback, useEffect, useState } from "react";
import { useIndexedDB } from "react-indexed-db-hook";
import InputField from "../fields/InputField";
import Model from "@/lib/Model";
import Entry from "./Entry";

type Props = {
  dictionary: Dictionary;
};

const ModelsList = ({ dictionary }: Props) => {
  const { getAll } = useIndexedDB("models");
  const [items, setItems] = useState<Model[]>([]);
  const [search, setSearch] = React.useState("");

  const handleSearch = (event: ChangeEvent<HTMLInputElement>) => {
    setSearch(event.target.value);
  };

  const filter = (nodes: Model[]) => {
    return nodes.filter((it) => {
      const name = it.name || "";
      return name.toLowerCase().includes(search.toLowerCase());
    });
  };

  const refreshData = useCallback(() => {
    getAll().then((allModels) => {
      if (allModels && allModels.length > 0) {
        setItems(allModels.reverse());
      }
    });
  }, [getAll]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  return (
    <div className="max-w-4xl mx-auto px-2">
      <InputField
        label={dictionary.contours.searchByName}
        name={"searchBy"}
        value={search}
        onChange={handleSearch}
      ></InputField>
      <div className="mt-4 flex flex-col gap-2">
        {filter(items).map((it) => (
          <Entry key={it.id} model={it} dictionary={dictionary} onDelete={refreshData} />
        ))}
      </div>
    </div>
  );
};

export default ModelsList;
