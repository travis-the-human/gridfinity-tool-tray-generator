"use client";
import useDebounced from "@/lib/utils/Debounced";
import React, { ChangeEvent, ReactNode, useEffect, useState } from "react";
import { FieldNotes } from "./FieldNote";

export type NumberRange = {
  min: number;
  max: number;
  step?: number;
};

type Props = {
  value?: string | number;
  label?: string;
  name: string;
  placeholder?: string;
  className?: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  autofocus?: boolean;
  slider?: boolean;
  numberRange?: NumberRange;
  onFocus?: () => void;
  onBlur?: () => void;
  // Shown to the right of the input, inside the field column.
  addon?: React.ReactNode;
  notes?: ReactNode;
  state?: "warning" | "error";
};

const NumberField = ({
  value,
  label,
  name,
  placeholder,
  className,
  onChange,
  autofocus,
  slider = false,
  numberRange = {
    min: 0,
    max: 255,
    step: 1,
  },
  onFocus,
  onBlur,
  addon,
  notes,
  state,
}: Props) => {
  const [inputValue, setInputValue] = useState<number>(value as number);

  const sliderSuffix = "-slider";
  const inputClass = slider ? "w-20" : "w-full";

  useEffect(() => {
    setInputValue(value as number);
  }, [value]);

  const { onChange: onChangeDebounced } = useDebounced(onChange, 150);

  const removeSuffix = (name: string) => {
    return name.replace(sliderSuffix, "");
  };

  const handleSlider = (sliderEvent: ChangeEvent<HTMLInputElement>) => {
    sliderEvent.target.name = removeSuffix(sliderEvent.target.name);
    const event = {
      target: {
        name: removeSuffix(name),
        value: sliderEvent.target.value,
      },
    } as ChangeEvent<HTMLInputElement>;
    onChangeDebounced(event);
    setInputValue(Number.parseFloat(sliderEvent.target.value));
  };

  const handleInput = (inputEvent: ChangeEvent<HTMLInputElement>) => {
    const value = inputEvent.target.value;
    setInputValue(Number.parseFloat(value));
    if(value !== "") {
      onChangeDebounced(inputEvent);
    }
  };

  return (
    <div className={"field flex flex-col " + (className ?? "")}>
      {label && (
        <span className="field-label field-label-row mb-1">
          <label htmlFor={name}>{label}</label>
          {notes && <FieldNotes>{notes}</FieldNotes>}
        </span>
      )}
      <div className="flex flex-row items-center gap-1 min-w-0">
        {slider && (
          <input
            className="flex-grow mr-2"
            type="range"
            id={name + sliderSuffix}
            name={name + sliderSuffix}
            min={numberRange.min}
            max={numberRange.max}
            step={numberRange.step}
            onChange={(event) => handleSlider(event)}
            value={inputValue}
          />
        )}

        <input
          className={
            "field-input min-w-0 " + inputClass + (state ? " is-" + state : "")
          }
          id={name}
          type="number"
          value={inputValue}
          name={name}
          min={numberRange.min}
          max={numberRange.max}
          step={numberRange.step}
          placeholder={placeholder}
          onChange={(event) => handleInput(event)}
          autoFocus={autofocus}
          onFocus={onFocus}
          onBlur={onBlur}
        />
        {addon}
      </div>
    </div>
  );
};

export default NumberField;
