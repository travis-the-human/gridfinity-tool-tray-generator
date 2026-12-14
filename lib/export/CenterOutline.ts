import ContourPoints from "@/lib/data/contour/ContourPoints";
import _findPathBounds from "@/lib/data/contour/queries/FindPathBounds";

// Moves an outline and its holes together so the outline is centred on the
// origin. (Centring each contour separately would move every hole to the
// middle of the outline.)
export const centerOutlineOnOrigin = (contours: ContourPoints[]): ContourPoints[] => {
  if (contours.length == 0) return contours;
  const { minX, maxX, minY, maxY } = _findPathBounds(contours[0])();
  const dx = (minX + maxX) / 2;
  const dy = (minY + maxY) / 2;
  return contours.map((contour) => ({
    points: contour.points.map((point) => ({ x: point.x - dx, y: point.y - dy })),
  }));
};
