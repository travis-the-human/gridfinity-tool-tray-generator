"use client";
import React from "react";
import { Tooltip } from "react-tooltip";

type Props = {
  value?: string | number;
  label?: string;
  name: string;
  placeholder?: string;
  className?: string;
  padding?: string;
  tooltip?: string;
};

const InfoField = ({ value, label, name, className, tooltip }: Props) => {
  return (
    <div className={"field flex flex-col " + (className ?? "")}>
      {label && <label className="field-label ml-4 mb-1">{label}</label>}
      <div className="flex flex-row flex-grow">
        <label className="my-auto ml-6" id={name}>
          {value}
        </label>
      </div>
      {tooltip && (
        <Tooltip anchorSelect={"#" + name} place="top">
          {tooltip}
        </Tooltip>
      )}
    </div>
  );
};

export default InfoField;
