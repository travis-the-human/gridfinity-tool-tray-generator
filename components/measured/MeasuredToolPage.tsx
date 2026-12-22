"use client";

import { Dictionary } from "@/app/dictionaries";
import dynamic from "next/dynamic";
import React, { Suspense } from "react";

const MeasuredToolForm = dynamic(() => import("./MeasuredToolForm"), { ssr: false });

const MeasuredToolPage = ({ dictionary }: { dictionary: Dictionary }) => (
  <Suspense fallback={<div className="p-4">Loading…</div>}>
    <MeasuredToolForm dictionary={dictionary}></MeasuredToolForm>
  </Suspense>
);

export default MeasuredToolPage;
