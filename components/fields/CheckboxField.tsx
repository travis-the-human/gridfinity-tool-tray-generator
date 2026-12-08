"use client";
import React, { ChangeEvent, HTMLInputTypeAttribute } from "react";

type Props = {
  value?: boolean;
  label: string;
  name: string;
  placeholder?: string;
  className?: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
};

const CheckboxField = ({
  value,
  label,
  name,
  placeholder,
  className,
  onChange,
}: Props) => {
  return (
    <div className={"flex items-center gap-2 py-1 " + className}>
      <input
        className="w-4 h-4 accent-black dark:accent-white"
        id={name}
        type={"checkbox"}
        checked={value}
        name={name}
        placeholder={placeholder}
        onChange={(event) => onChange(event)}
      />
      {label && (
        <label className="w-full cursor-pointer" htmlFor={name}>
          {label}
        </label>
      )}
    </div>
  );
};

export default CheckboxField;
