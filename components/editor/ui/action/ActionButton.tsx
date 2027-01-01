"use client";

import { Dictionary } from "@/app/dictionaries";
import React, { ReactNode } from "react";
import { Tooltip } from "react-tooltip";

type Props = {
  dictionary: Dictionary;
  id: string;
  onClick: () => void;
  icon?: ReactNode;
  label?: string;
  tooltip?: string;
  className?: string;
  hotkey?: string;
  hotkeyCtrl?: boolean;
  disabled?: boolean;
};

// Compact toolbar button: small icon with the label beside it.
const ActionButton = ({
  id,
  onClick,
  icon,
  label,
  tooltip,
  className,
  hotkey,
  hotkeyCtrl,
  disabled,
}: Props) => {
  React.useEffect(() => {
    if (!hotkey || disabled) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      // Typing in a field never triggers toolbar shortcuts.
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      const ctrlMatches = hotkeyCtrl ? event.ctrlKey : true;
      if (event.key === hotkey && ctrlMatches) {
        event.preventDefault();
        onClick();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [hotkey, hotkeyCtrl, onClick, disabled]);

  return (
    <>
      <button
        id={id}
        type="button"
        onClick={onClick}
        disabled={disabled}
        className={
          "btn btn-small gap-1 px-2 " +
          (className ?? "")
        }
      >
        {icon && <span className="size-5 shrink-0">{icon}</span>}
        {label && <span>{label}</span>}
      </button>
      {tooltip && (
        <Tooltip anchorSelect={"#" + id} place="top">
          {tooltip}
        </Tooltip>
      )}
    </>
  );
};

export default ActionButton;
