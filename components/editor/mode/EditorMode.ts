import { ReactNode } from "react";

enum EditorMode {
  EDIT,
  CONTOUR_EDIT,
  RESULT,
}

export type EditorModeConfig = {
  view: () => JSX.Element;
  // Everything below the viewport, for modes without separate panels.
  toolbar?: () => JSX.Element;
  contextProvider: (children: JSX.Element) => JSX.Element;
  // Optional split layout: tree left of the viewport, actions in a bar
  // below it and properties below the actions.
  sidebar?: () => JSX.Element;
  actions?: () => JSX.Element;
  properties?: () => JSX.Element;
};

export default EditorMode;
