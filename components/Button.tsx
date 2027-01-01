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

// Looks come from the .btn classes in app/globals.css (values in theme.css).
const STYLES = {
  primary: "btn btn-primary",
  secondary: "btn",
  red: "btn btn-danger",
  disabled: "btn btn-disabled",
};

const SIZES = {
  big: "btn-big",
  medium: "btn-small",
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
      className={buttonStyle + " " + sizeStyle + (className ? " " + className : "")}
      onClick={(event) => onClick && onClick(event)}
    >
      {children}
    </button>
  );
};

export default Button;
