"use client";

import { Dictionary } from "@/app/dictionaries";
import dynamic from "next/dynamic";
import React, { Suspense } from "react";

const ToolDepths = dynamic(() => import("./ToolDepths"), { ssr: false });

const ToolDepthsPage = ({ dictionary }: { dictionary: Dictionary }) => (
  <Suspense fallback={<div className="p-4">Loading…</div>}>
    <ToolDepths dictionary={dictionary}></ToolDepths>
  </Suspense>
);

export default ToolDepthsPage;
