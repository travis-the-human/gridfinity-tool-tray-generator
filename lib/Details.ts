import Orientation from "./Orientation"

type Details = {
  name: string;
  orientation: Orientation,
  width: number,
  height: number,
  // Thickness of the traced tool in mm, used as the default pocket depth.
  thickness?: number
  // Set for the sample photo, so the Details form starts with its name.
  sample?: boolean
}

export default Details;