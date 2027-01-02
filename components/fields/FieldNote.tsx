"use client";

import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

export type NoteKind = "info" | "warning" | "error";

type Props = {
  kind?: NoteKind;
  // Short heading for warnings and errors (coloured), optional for info.
  title?: ReactNode;
  children?: ReactNode;
  id?: string;
};

const WIDTH = 260;

// A small icon after a field's name (or the panel title) that holds a note:
// info shows a dark tip on hover and stays open when clicked; warnings and
// errors open a pop-up only when clicked. Click elsewhere or press Escape to
// close. The tip is drawn in a portal so the properties column never clips it.
const FieldNote = ({ kind = "info", title, children, id }: Props) => {
  const [pinned, setPinned] = useState(false);
  const [hover, setHover] = useState(false);
  const [place, setPlace] = useState<{ left: number; top: number; arrow: number; above: boolean }>();
  const iconRef = useRef<HTMLButtonElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const open = pinned || (kind == "info" && hover);

  useEffect(() => {
    if (!pinned) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent && event.key != "Escape") return;
      const target = event.target as Node;
      if (event instanceof PointerEvent && (iconRef.current?.contains(target) || tipRef.current?.contains(target))) return;
      setPinned(false);
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", close);
    };
  }, [pinned]);

  const position = useCallback(() => {
    const icon = iconRef.current;
    if (!icon) return;
    const rect = icon.getBoundingClientRect();
    const height = tipRef.current?.offsetHeight ?? 80;
    const left = Math.max(8, Math.min(rect.left - 16, window.innerWidth - WIDTH - 8));
    const arrow = rect.left + rect.width / 2 - left;
    const above = kind == "info" && !pinned ? rect.top - height - 10 > 8 : rect.bottom + height + 10 > window.innerHeight - 8;
    setPlace({ left, top: above ? rect.top - height - 10 : rect.bottom + 10, arrow, above });
  }, [kind, pinned]);

  useLayoutEffect(() => {
    if (!open) return;
    position();
    const frame = requestAnimationFrame(position);
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
    };
  }, [open, position]);

  if (!children && !title) return null;
  const dark = kind == "info" && !pinned;
  return (
    <>
      <button
        ref={iconRef}
        id={id}
        type="button"
        aria-label={kind == "info" ? "More information" : kind == "warning" ? "Warning" : "Error"}
        aria-expanded={open}
        className={`note-icon note-${kind}` + (open ? " is-open" : "")}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setPinned((current) => !current);
        }}
      >
        {kind == "info" ? (
          "i"
        ) : kind == "warning" ? (
          <svg viewBox="0 0 16 15" aria-hidden="true">
            <path d="M8 1 L15.2 14 H0.8 Z" fill="currentColor" stroke="currentColor" strokeLinejoin="round" />
            <rect x="7.2" y="5" width="1.6" height="5" fill="var(--page)" />
            <rect x="7.2" y="11" width="1.6" height="1.6" fill="var(--page)" />
          </svg>
        ) : (
          "!"
        )}
      </button>
      {open &&
        typeof document != "undefined" &&
        createPortal(
          <div
            ref={tipRef}
            role="tooltip"
            className={(dark ? "note-tip" : `note-pop note-pop-${kind}`) + (place?.above ? " is-above" : "")}
            style={{
              left: place?.left ?? -9999,
              top: place?.top ?? -9999,
              width: WIDTH,
              ["--arrow" as any]: `${(place?.arrow ?? 20) - 6}px`,
            }}
            onPointerDown={(event) => event.stopPropagation()}
          >
            {!dark && (
              <button type="button" className="note-close" aria-label="Close" onClick={() => setPinned(false)}>
                ✕
              </button>
            )}
            {title && <b className="note-title">{title}</b>}
            {children}
          </div>,
          document.body
        )}
    </>
  );
};

export default FieldNote;

// Several notes side by side (after a field's name or the panel title).
export const FieldNotes = ({ children }: { children?: ReactNode }) => (
  <span className="field-notes">{children}</span>
);

// The strongest state among a field's notes, for its border colour.
export const stateOf = (...kinds: (NoteKind | false | undefined | null)[]) =>
  kinds.includes("error") ? "error" : kinds.includes("warning") ? "warning" : undefined;

// Slot beside the properties panel's title; panels put notes that belong to
// the whole item there with <PanelNotes>.
const PanelNotesContext = createContext<HTMLElement | null>(null);
export const PanelNotesSlot = PanelNotesContext.Provider;
export const PanelNotes = ({ children }: { children?: ReactNode }) => {
  const slot = useContext(PanelNotesContext);
  if (!slot) return null;
  return createPortal(children, slot);
};
