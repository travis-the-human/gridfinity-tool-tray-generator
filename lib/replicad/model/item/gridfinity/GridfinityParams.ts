type GridfinityParams = {
  xSize: number;
  ySize: number;
  height: number;
  keepFull: boolean;
  insideHeight: number;
  wallThickness: number;
  withMagnet: boolean;
  withScrew: boolean;
  magnetRadius: number;
  magnetHeight: number;
  screwRadius: number;
  gridSize: number;
  includeLip: boolean;
  // Hollow bins only: compartments along X and Y (1 = no dividers).
  compartmentsX?: number;
  compartmentsY?: number;
  // Filament colour (hex) for the editor and colour-aware exports.
  color?: string;
};

export const defaultGridfinityParams = (): GridfinityParams => {
  return {
    xSize: 5,
    ySize: 2,
    height: 3,
    keepFull: true,
    insideHeight: 1,
    wallThickness: 1.2,
    withMagnet: false,
    withScrew: false,
    magnetRadius: 3.25,
    magnetHeight: 2,
    screwRadius: 1.5,
    gridSize: 42.0,
    includeLip: true,
    compartmentsX: 1,
    compartmentsY: 1,
  };
};

export default GridfinityParams;
