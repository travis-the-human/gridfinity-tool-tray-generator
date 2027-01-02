import Orientation from "./Orientation"

type Details = {
  name: string;
  orientation: Orientation,
  width: number,
  height: number,
  // Height of the tool lying down, in mm: how tall it is drawn standing in
  // its pocket (and checked against the drawer's height).
  thickness?: number
  // The ideal pocket depth in mm, where the pocket depth starts; when not
  // given, the pocket starts at the tool height.
  pocketDepth?: number
  // Set for the sample photo, so the Details form starts with its name.
  sample?: boolean
}

// Where a tool's pocket depth starts: its ideal pocket depth, else its height.
export const startingDepthOf = (details?: Details): number | undefined =>
  details?.pocketDepth && details.pocketDepth > 0
    ? details.pocketDepth
    : details?.thickness && details.thickness > 0
      ? details.thickness
      : undefined;

export default Details;