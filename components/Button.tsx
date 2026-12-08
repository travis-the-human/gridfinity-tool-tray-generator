"use client";

import React, { FormEventHandler, ReactNode, useEffect } from "react";

type Props = {
  id?: string;
  className?: string;
  children?: ReactNode;
  onClick?: FormEventHandler<HTMLButtonElement>;
  type?: "submit" | "reset" | "button";
  style?: "primary" | "secondary" | "red" | "disabled";
  size?: "big" | "medium" | "none";
  hotkey?: string;
  hotkeyCtrl?: boolean;
};

const STYLES = {
  primary: "bg-black dark:bg-white text-white dark:text-black",
  secondary:
    "bg-white dark:bg-black text-black dark:text-white border-2 border-black dark:border-white",
  red: "bg-white dark:bg-black text-red border-2 border-red",
  disabled: "bg-white dark:bg-black text-gray border-2 border-gray",
};

const SIZES = {
  big: "w-full rounded-lg px-4 py-2 font-semibold",
  medium: "rounded-md px-2 py-1 text-sm",
  none: "",
};

const Button = ({
  id,
  className,
  children,
  onClick,
  type,
  style,
  hotkey,
  hotkeyCtrl,
  size = "big",
}: Props) => {
  const buttonStyle = style ? STYLES[style] : STYLES["primary"];

  useEffect(() => {
    const handleControlKey = (event: KeyboardEvent) =>
      hotkeyCtrl ? event.ctrlKey : true;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (hotkey && event.key === hotkey && handleControlKey(event)) {
        if (onClick) {
          event.preventDefault();
          onClick(event as any); // Trigger the onClick function
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [hotkey, hotkeyCtrl, onClick]);

  const sizeStyle = SIZES[size];

  return (
    <button
      id={id}
      type={type ? type : "submit"}
      className={" " + buttonStyle + " " + sizeStyle + " " + className}
      onClick={(event) => onClick && onClick(event)}
    >
      {children}
    </button>
  );
};

export default Button;
