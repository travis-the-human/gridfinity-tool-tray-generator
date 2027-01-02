"use client";
import React, { ChangeEvent, ReactNode } from "react";
import { FieldNotes } from "./FieldNote";

type Props = {
  value?: boolean;
  label: string;
  name: string;
  placeholder?: string;
  className?: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  notes?: ReactNode;
};

const CheckboxField = ({
  value,
  label,
  name,
  placeholder,
  className,
  onChange,
  notes,
}: Props) => {
  return (
    <div className={"field-checkbox flex items-center gap-2 py-1 " + (className ?? "")}>
      <input
        className="w-[18px] h-[18px]"
        id={name}
        type={"checkbox"}
        checked={value}
        name={name}
        placeholder={placeholder}
        onChange={(event) => onChange(event)}
      />
      {label && (
        <label className={(notes ? "" : "w-full ") + "cursor-pointer"} htmlFor={name}>
          {label}
        </label>
      )}
      {notes && <FieldNotes>{notes}</FieldNotes>}
    </div>
  );
};

export default CheckboxField;
