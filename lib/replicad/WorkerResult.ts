import { ShapeMesh } from "replicad";
import { ReplicadMeshedEdges } from "replicad-threejs-helper";

export type ReplicadMeshData = {
  faces: ShapeMesh;
  edges: ReplicadMeshedEdges;
};
type ReplicadResult = {
  messageId: string;
  models: ReplicadMeshData[];
  // Filament colour of each model, when known.
  colors?: string[];
};

export default ReplicadResult;
