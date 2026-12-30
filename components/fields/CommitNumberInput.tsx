"use client";

import React, { useEffect, useRef, useState } from "react";

type Props = {
  value: number;
  // Called with the typed number when the user presses Enter or leaves the field.
  onCommit: (value: number) => void;
  step?: number;
  min?: number;
  className?: string;
  id?: string;
};

// A number field that lets the user type freely and applies the value only
// on Enter or when leaving the field, so clamping or rounding never fights
// the keystrokes in between.
const CommitNumberInput = ({ value, onCommit, step, min, className, id }: Props) => {
  const [text, setText] = useState(String(value));
  const editing = useRef(false);

  useEffect(() => {
    if (!editing.current) setText(String(value));
  }, [value]);

  const commit = () => {
    editing.current = false;
    const parsed = parseFloat(text);
    if (Number.isFinite(parsed)) onCommit(parsed);
    else setText(String(value));
  };

  return (
    <input
      id={id}
      className={className}
      type="number"
      step={step}
      min={min}
      value={text}
      onFocus={() => (editing.current = true)}
      onChange={(event) => {
        editing.current = true;
        setText(event.target.value);
      }}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key == "Enter") {
          commit();
          (event.target as HTMLInputElement).blur();
        } else if (event.key == "Escape") {
          editing.current = false;
          setText(String(value));
        }
      }}
    ></input>
  );
};

export default CommitNumberInput;
