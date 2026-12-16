"use client";

import IconButton from "@/components/IconButton";
import React from "react";
import { useEditorContext } from "../../EditorContext";
import { Tooltip } from "react-tooltip";

// Fits the whole drawer in the view.
const ZoomAllButton = () => {
  const { requestZoomAll, withHotkey } = useEditorContext();
  const id = "zoom-all-button";
  return (
    <IconButton id={id} className="mr-auto mt-1 ml-1" onClick={requestZoomAll} {...withHotkey("f")}>
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
      </svg>
      <Tooltip anchorSelect={"#" + id} place="top">
        Zoom all (F)
      </Tooltip>
    </IconButton>
  );
};

export default ZoomAllButton;
