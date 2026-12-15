"use client";

import React, { ReactNode, useEffect, useRef, useState } from "react";

type Props = {
  id?: string;
  children: ReactNode;
};

// A small "?" that shows an explanation on hover, or stays open when
// clicked (tap on touch screens). Click elsewhere or press Escape to close.
const HelpTip = ({ id, children }: Props) => {
  const [pinned, setPinned] = useState(false);
  const [hover, setHover] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!pinned) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent && event.key != "Escape") return;
      if (event instanceof PointerEvent && ref.current?.contains(event.target as Node)) return;
      setPinned(false);
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", close);
    };
  }, [pinned]);

  return (
    <span
      ref={ref}
      className="relative inline-flex shrink-0"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <button
        id={id}
        type="button"
        aria-label="Help"
        aria-expanded={pinned || hover}
        className="size-5 rounded-full border border-current text-xs leading-none opacity-60 hover:opacity-100"
        onClick={(event) => {
          event.preventDefault();
          setPinned((current) => !current);
        }}
      >
        ?
      </button>
      {(pinned || hover) && (
        <span
          role="tooltip"
          className="help-tip absolute right-0 top-6 z-30 w-72 p-2 rounded-md shadow-lg text-xs leading-snug bg-white dark:bg-black border border-black/20 dark:border-white/30"
        >
          {children}
        </span>
      )}
    </span>
  );
};

export default HelpTip;
