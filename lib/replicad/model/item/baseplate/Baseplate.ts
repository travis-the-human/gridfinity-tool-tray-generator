import { v4 as randomUUID } from "uuid";
import Item from "../../Item";
import ItemType from "../../ItemType";
import { zeroPoint } from "@/lib/Point3D";
import { PrinterBed, defaultPrinterBed } from "../gridfinity/BedSplit";

export enum BaseplateSplitMode {
  // One piece.
  NONE = "none",
  // Lines the user clicks in the view.
  MANUAL = "manual",
  // Pieces of at most maxCellsX x maxCellsY cells.
  CELLS = "cells",
  // The fewest pieces that fit the printer bed.
  BED = "bed",
}

export type BaseplateParams = {
  splitMode: BaseplateSplitMode;
  // Manual split lines, as cell boundaries (1 .. count - 1).
  cutsX: number[];
  cutsY: number[];
  maxCellsX: number;
  maxCellsY: number;
  bed: PrinterBed;
  // Extend the outer pieces to the drawer's inside size, if it is set.
  fillDrawer: boolean;
  // Dovetail clips across the seams of a split baseplate (default on).
  clips?: boolean;
  // Clip fit, mm on each side; negative is a press fit (default -0.02).
  clipFit?: number;
  // Filament colour (hex) for the editor and colour-aware exports.
  color?: string;
};

// The Gridfinity baseplate for the whole drawer. There is at most one per
// drawer, beside the organizers.
type Baseplate = {
  type: ItemType.Baseplate;
  params: BaseplateParams;
};

export const defaultBaseplateParams = (): BaseplateParams => ({
  splitMode: BaseplateSplitMode.BED,
  cutsX: [],
  cutsY: [],
  maxCellsX: 5,
  maxCellsY: 5,
  bed: defaultPrinterBed(),
  fillDrawer: true,
});

export const baseplateItemOf = (
  params: BaseplateParams = defaultBaseplateParams()
): Item & Baseplate => ({
  id: randomUUID(),
  type: ItemType.Baseplate,
  name: "Baseplate",
  params,
  translation: zeroPoint(),
  rotation: zeroPoint(),
});

export default Baseplate;
