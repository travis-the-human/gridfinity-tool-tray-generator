import ItemType from "../../ItemType";
import Item from "../../Item";
import BooleanOperation from "../../BooleanOperation";
import { v4 as randomUUID } from "uuid";
import ContourPoints, {
  ContourOutline,
  contourPointsOf,
  modifyContour,
  modifyContourList,
  queryContour,
} from "@/lib/data/contour/ContourPoints";
import { zeroPoint } from "@/lib/Point3D";
import {
  centerPoints,
  Context,
  contourOutlineOf,
} from "@/context/DetailsContext";
import Point from "@/lib/data/Point";
import { paperDimensionsOfDetailsContext } from "@/lib/opencv/PaperSettings";
import { ItemModification } from "../Modification";
import CutoutParams from "./CutoutParams";
import { axisPoints, CutoutZones, deepestOf, splitLinePoints } from "@/lib/data/contour/ToolZones";

type Contour = {
  type: ItemType.Contour;
  points: ContourPoints[];
  height: number;
  offset: Point;
  detailsContextId?: number;
  modifications?: ItemModification[];
  // Pocket options; absent on contours from older models.
  cutout?: CutoutParams;
  // Pocket depth zones saved with the tool; `height` is then the deepest.
  zones?: CutoutZones;
  // Text that moves and copies with the cutout, placed in its frame.
  items?: Item[];
  // How tall the tool stands lying in its pocket (its height as measured),
  // independent of the pocket depth (`height`); used for the height ghost and
  // the drawer-height check.
  toolHeight?: number;
};

const offsetOf = (contourOutline: ContourOutline, context: Context): Point => {
  const paperDimensions = paperDimensionsOfDetailsContext(context);
  const centeredPoints = modifyContour(contourOutline.outline).centerPoints(
    paperDimensions
  );
  const bounds = queryContour(centeredPoints).findPathBounds();
  return {
    x: -(bounds.maxX + bounds.minX) / 2,
    y: (bounds.maxY + bounds.minY) / 2,
  };
};

export const contourItemFromContext = (
  context: Context,
  contourIndex: number,
  height: number
) => {
  const name = context.details.name;
  const contourOutline = contourOutlineOf(context, contourIndex);
  const offset = offsetOf(contourOutline, context);
  const centeredPoints = centerPoints(context, contourPointsOf(contourOutline));
  const offsetPoints = modifyContourList(centeredPoints).offsetPoints(offset);

  // Depths saved with the tool replace the height asked for.
  const saved = context.zones;
  const item = contourItemOf(offsetPoints, name, deepestOf(saved, height), offset, context.id);
  const measured = context.details?.thickness;
  item.toolHeight = measured && measured > 0 ? measured : item.height;
  if (saved && saved.depths.length > 0) {
    // The split lines go through the same steps as the outline.
    const axis = axisPoints(saved);
    const lines = [
      { points: [axis.from, axis.to] },
      ...splitLinePoints(saved).map((it) => ({ points: [it.a, it.b] })),
    ];
    const [movedAxis, ...moved] = modifyContourList(centerPoints(context, lines)).offsetPoints(offset);
    item.zones = {
      lines: moved.map((it) => ({ a: it.points[0], b: it.points[1] })),
      depths: moved.length > 0 ? [...saved.depths] : [saved.depths[0]],
      axis: { from: movedAxis.points[0], to: movedAxis.points[1] },
    };
  }
  return item;
};

export const contourItemOf = (
  points: ContourPoints[],
  name: string,
  height: number,
  offset: Point,
  detailsContextId?: number,
  modifications?: ItemModification[]
): Item & Contour => {
  return {
    id: randomUUID(),
    type: ItemType.Contour,
    name: name ? name : "Tool cutout",
    points: points,
    height: height,
    offset: offset,
    translation: zeroPoint(),
    rotation: zeroPoint(),
    booleanOperation: BooleanOperation.CUT,
    detailsContextId: detailsContextId,
    modifications: modifications ? modifications : [],
  };
};

export default Contour;
