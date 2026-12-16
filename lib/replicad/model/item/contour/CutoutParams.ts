import Point from "@/lib/data/Point";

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
  // Finger holes: round holes placed anywhere in the organizer (positions in
  // the cutout's own frame, mm), going from the top down to `holeDepth`
  // below the pocket floor, so a finger can get beside and under the tool.
  fingerHoles?: Point[];
  holeDiameter?: number;
  holeDepth?: number;
  // Replaced by fingerHoles (fork 2026.12.14 finger pulls); migrated on load.
  fingerPulls?: number[];
  pullWidth?: number;
  pullReach?: number;
  pullInset?: number;
  pullExtraDepth?: number;
};

export const FINGER_HOLE_DEFAULTS = {
  holeDiameter: 20,
  holeDepth: 4,
};

export const fingerHoleSettingsOf = (params: CutoutParams) => ({
  positions: params.fingerHoles ?? [],
  diameter: params.holeDiameter ?? FINGER_HOLE_DEFAULTS.holeDiameter,
  depth: params.holeDepth ?? FINGER_HOLE_DEFAULTS.holeDepth,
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
