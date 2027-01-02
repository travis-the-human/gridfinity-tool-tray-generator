import React, { ChangeEvent, ReactNode } from "react";
import { FieldNotes } from "./FieldNote";

export type Option = {
  value: string | number;
  label: string;
};

type Props = {
  value?: string | number;
  label: string;
  name: string;
  placeholder?: string;
  className?: string;
  options: Array<Option>;
  onChange: (event: ChangeEvent<HTMLSelectElement>) => void;
  notes?: ReactNode;
};

const SelectField = ({
  value,
  label,
  name,
  placeholder,
  className,
  options,
  onChange,
  notes,
}: Props) => {
  return (
    <div className={"field flex flex-col " + (className ?? "")}>
      {label && (
        <span className="field-label field-label-row mb-1">
          <label htmlFor={name}>{label}</label>
          {notes && <FieldNotes>{notes}</FieldNotes>}
        </span>
      )}
      {/* TODO add custom chevron to select */}
      <select
        className="field-input w-full"
        id={name}
        value={value ? value : ""}
        name={name}
        onChange={(event) => onChange(event)}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((option, index) => (
          <option key={index} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
};

export default SelectField;
