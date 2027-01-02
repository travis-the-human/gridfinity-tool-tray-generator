"use client";

import React, { ChangeEvent, ReactNode } from "react";
import { useEditorContext } from "../EditorContext";
import NumberField, { NumberRange } from "@/components/fields/NumberField";
import FieldNote from "@/components/fields/FieldNote";

type Props = {
  value?: string | number;
  label?: string;
  name: string;
  className?: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  numberRange?: NumberRange;
  tooltip?: string;
  addon?: React.ReactNode;
  notes?: ReactNode;
  state?: "warning" | "error";
};

const EditField = ({
  value,
  label,
  name,
  onChange,
  className,
  numberRange,
  tooltip,
  addon,
  notes,
  state,
}: Props) => {
  const { setInputFieldFocused } = useEditorContext();

  const onBlur = () => {
    setInputFieldFocused(false);
  };

  const onFocus = () => {
    setInputFieldFocused(true);
  };

  return (
    <>
      <NumberField
        className={className}
        value={value}
        onChange={onChange}
        label={label}
        name={name}
        numberRange={numberRange}
        onBlur={onBlur}
        onFocus={onFocus}
        addon={addon}
        state={state}
        notes={
          tooltip || notes ? (
            <>
              {tooltip && <FieldNote>{tooltip}</FieldNote>}
              {notes}
            </>
          ) : undefined
        }
      ></NumberField>
    </>
  );
};

export default EditField;
