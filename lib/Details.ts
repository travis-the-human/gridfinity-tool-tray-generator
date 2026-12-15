import Orientation from "./Orientation"

type Details = {
  name: string;
  orientation: Orientation,
  width: number,
  height: number,
  // Thickness of the traced tool in mm, used as the default pocket depth.
  thickness?: number
}

export default Details;