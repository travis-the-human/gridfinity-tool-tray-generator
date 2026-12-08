import { Dictionary } from "@/app/dictionaries";
import { EditorModeConfig } from "../EditorMode";
import EditCanvas from "./EditCanvas";
import EditToolbar from "./EditToolbar";
import { GridfinitySplitContextProvider } from "./GridfinitySplitContext";
import { EditActions, EditProperties, EditSidebar } from "./EditPanels";

type Props = {
  dictionary: Dictionary;
};

const EditMode = ({ dictionary }: Props): EditorModeConfig => {
  const mode = {
    view: () => {
      return <EditCanvas dictionary={dictionary}></EditCanvas>;
    },
    toolbar: () => {
      return <EditToolbar dictionary={dictionary}></EditToolbar>;
    },
    sidebar: () => <EditSidebar dictionary={dictionary}></EditSidebar>,
    actions: () => <EditActions dictionary={dictionary}></EditActions>,
    properties: () => <EditProperties dictionary={dictionary}></EditProperties>,
    contextProvider: (children: JSX.Element) => {
      return (
        <GridfinitySplitContextProvider>
          {children}
        </GridfinitySplitContextProvider>
      );
    },
  };
  return mode;
};

export default EditMode;
