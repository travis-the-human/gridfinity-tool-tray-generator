"use client";

import React, { ReactNode, useEffect } from "react";

type Props = {
  onClick: () => void;
  children: ReactNode;
  className?: string;
  hotkey?: string;
  hotkeyCtrl?: boolean;
  id?: string;
  dataTestId?: string;
};

const IconButton = ({
  id,
  onClick,
  children,
  className,
  hotkey,
  hotkeyCtrl,
  dataTestId,
}: Props) => {
  useEffect(() => {
    const handleControlKey = (event: KeyboardEvent) =>
      hotkeyCtrl ? event.ctrlKey : true;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (hotkey && event.key === hotkey && handleControlKey(event)) {
        if (onClick) {
          event.preventDefault();
          onClick();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [hotkey, hotkeyCtrl, onClick]);

  return (
    <button
      id={id}
      data-testid={dataTestId}
      onClick={onClick}
      className={`btn btn-icon [&_svg]:w-5 [&_svg]:h-5 ${className ?? ""}`}
    >
      {children}
    </button>
  );
};

export default IconButton;
