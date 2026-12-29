import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
  useCallback,
} from "react";
import EditorMode from "./mode/EditorMode";
import ContourIndex from "../../lib/data/contour/ContourIndex";

type EditorContextType = {
  editorMode: EditorMode;
  setEditorMode: React.Dispatch<React.SetStateAction<EditorMode>>;
  disableCamera: boolean;
  setDisableCamera: React.Dispatch<React.SetStateAction<boolean>>;
  wireframe: boolean;
  setWireframe: React.Dispatch<React.SetStateAction<boolean>>;
  selectedId: string | undefined;
  setSelectedId: React.Dispatch<React.SetStateAction<string | undefined>>;
  // The drawer shown in the view; a project can hold several.
  activeDrawerId: string | undefined;
  setActiveDrawerId: React.Dispatch<React.SetStateAction<string | undefined>>;
  // Shows the "dimensions of your drawer" dialog.
  newDrawerDialogOpen: boolean;
  setNewDrawerDialogOpen: React.Dispatch<React.SetStateAction<boolean>>;
  selectedPoint: ContourIndex | undefined;
  setSelectedPoint: React.Dispatch<
    React.SetStateAction<ContourIndex | undefined>
  >;
  setInputFieldFocused: React.Dispatch<React.SetStateAction<boolean>>;
  // Increases each time "zoom all" is asked for; the view refits on change.
  zoomAllRequest: number;
  requestZoomAll: () => void;
  // Id of the tree item whose name is being edited (Rename action).
  renamingId: string | undefined;
  // Opens the export dialog: for the whole project, or one item and its contents.
  exportRequest: ExportRequest | undefined;
  setExportRequest: React.Dispatch<React.SetStateAction<ExportRequest | undefined>>;
  // Tool cutouts picked with Ctrl-click (one organizer); empty or a single
  // id means an ordinary single selection.
  selectedIds: string[];
  setSelectedIds: React.Dispatch<React.SetStateAction<string[]>>;
  // A short message shown over the view for a few seconds.
  notice: string | undefined;
  setNotice: React.Dispatch<React.SetStateAction<string | undefined>>;
  cutoutPick: CutoutPick | undefined;
  setCutoutPick: React.Dispatch<React.SetStateAction<CutoutPick | undefined>>;
  setRenamingId: React.Dispatch<React.SetStateAction<string | undefined>>;
  transformEditFocused: boolean;
  setTransformEditFocused: React.Dispatch<React.SetStateAction<boolean>>;
  withHotkey: (
    key: string,
    hotkeyCtrl?: boolean
  ) => {
    hotkey: string;
    hotkeyCtrl: boolean | undefined;
  };
};

export type ExportRequest = { itemId?: string };

// Waiting for the user to click a second cutout: line the first one up with
// it, or set the gap between the two.
export type CutoutPick = {
  sourceId: string;
  mode: "align-edge" | "offset";
  side?: "left" | "right" | "front" | "back";
  gap?: number;
};

const EditorContext = createContext<EditorContextType | undefined>(undefined);

export const EditorProvider = ({ children }: { children: ReactNode }) => {
  const [editorMode, setEditorMode] = useState<EditorMode>(EditorMode.EDIT);
  const [disableCamera, setDisableCamera] = useState<boolean>(false);
  const [wireframe, setWireframe] = useState(false);
  const [selectedId, setSelectedId] = useState<string>();
  const [activeDrawerId, setActiveDrawerId] = useState<string>();
  const [newDrawerDialogOpen, setNewDrawerDialogOpen] = useState(false);
  const [selectedPoint, setSelectedPoint] = useState<ContourIndex>();
  const [inputFieldFocused, setInputFieldFocused] = useState(false);

  const [transformEditFocused, setTransformEditFocused] = useState(false);
  const [zoomAllRequest, setZoomAllRequest] = useState(0);
  const requestZoomAll = useCallback(() => setZoomAllRequest((it) => it + 1), []);
  const [renamingId, setRenamingId] = useState<string>();
  const [exportRequest, setExportRequest] = useState<ExportRequest>();
  const [cutoutPick, setCutoutPick] = useState<CutoutPick>();
  const [notice, setNotice] = useState<string>();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  // A plain selection change ends a Ctrl-click selection.
  useEffect(() => {
    setSelectedIds((current) => (selectedId && current.includes(selectedId) ? current : []));
  }, [selectedId]);

  const withHotkey = useCallback(
    (key: string, hotkeyCtrl?: boolean) => {
      if (inputFieldFocused || transformEditFocused) {
        return {
          hotkey: "",
          hotkeyCtrl: undefined,
        };
      } else {
        return {
          hotkey: key,
          hotkeyCtrl: hotkeyCtrl ? true : undefined,
        };
      }
    },
    [inputFieldFocused, transformEditFocused]
  );

  return (
    <EditorContext.Provider
      value={{
        editorMode,
        setEditorMode,
        disableCamera,
        setDisableCamera,
        wireframe,
        setWireframe,
        selectedId,
        setSelectedId,
        activeDrawerId,
        setActiveDrawerId,
        newDrawerDialogOpen,
        setNewDrawerDialogOpen,
        selectedPoint,
        setSelectedPoint,
        setInputFieldFocused,
        zoomAllRequest,
        requestZoomAll,
        renamingId,
        setRenamingId,
        exportRequest,
        setExportRequest,
        selectedIds,
        setSelectedIds,
        notice,
        setNotice,
        cutoutPick,
        setCutoutPick,
        transformEditFocused,
        setTransformEditFocused,
        withHotkey,
      }}
    >
      {children}
    </EditorContext.Provider>
  );
};

export const useEditorContext = (): EditorContextType => {
  const context = useContext(EditorContext);
  if (context === undefined) {
    throw new Error("useEditorContext must be used within an EditorProvider");
  }
  return context;
};
