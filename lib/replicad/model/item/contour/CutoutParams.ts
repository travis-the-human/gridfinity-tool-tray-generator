// How a contour is cut into its organizer as a tool pocket.
type CutoutParams = {
  // Extra space around the traced outline, in mm.
  clearance: number;
  // Size of the 45° lead-in chamfer around the top edge, in mm (0 = none).
  chamfer: number;
  fingerNotch: boolean;
  notchDiameter: number;
  // Notch centre relative to the centre of the outline, in mm.
  notchOffsetX: number;
  notchOffsetY: number;
  // 0 means as deep as the cutout.
  notchDepth: number;
};

export const defaultCutoutParams = (): CutoutParams => ({
  clearance: 0.5,
  chamfer: 1,
  fingerNotch: false,
  notchDiameter: 20,
  notchOffsetX: 0,
  notchOffsetY: 0,
  notchDepth: 0,
});

export default CutoutParams;
