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
  // Finger pulls: slots across the edge of the pocket, deeper than its
  // floor, so a finger can get beside and under the tool to lift it out.
  // Positions are fractions (0-1) of the way round the outline.
  fingerPulls?: number[];
  pullWidth?: number;
  // How far the slot reaches outside the pocket edge, mm.
  pullReach?: number;
  // How far it reaches in under the tool, mm.
  pullInset?: number;
  // How much deeper than the pocket floor it goes, mm.
  pullExtraDepth?: number;
};

export const FINGER_PULL_DEFAULTS = {
  pullWidth: 20,
  pullReach: 10,
  pullInset: 8,
  pullExtraDepth: 4,
};

export const fingerPullSettingsOf = (params: CutoutParams) => ({
  positions: params.fingerPulls ?? [],
  width: params.pullWidth ?? FINGER_PULL_DEFAULTS.pullWidth,
  reach: params.pullReach ?? FINGER_PULL_DEFAULTS.pullReach,
  inset: params.pullInset ?? FINGER_PULL_DEFAULTS.pullInset,
  extraDepth: params.pullExtraDepth ?? FINGER_PULL_DEFAULTS.pullExtraDepth,
});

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
