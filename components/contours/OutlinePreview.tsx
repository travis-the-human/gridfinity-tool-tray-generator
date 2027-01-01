import { ContourOutline } from "@/lib/data/contour/ContourPoints";
import Point from "@/lib/data/Point";

type Props = {
  contours: ContourOutline[];
  className?: string;
};

const PADDING = 4;

const pathOf = (points: Point[]) =>
  points.length == 0
    ? ""
    : points.map((p, i) => `${i == 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ") + " Z";

export const outlineBoundsOf = (contours: ContourOutline[]) => {
  const points = contours.flatMap((c) => c.outline?.points ?? []);
  if (points.length == 0) return undefined;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  return {
    minX: Math.min(...xs),
    minY: Math.min(...ys),
    width: Math.max(...xs) - Math.min(...xs),
    height: Math.max(...ys) - Math.min(...ys),
  };
};

// The saved outline(s), zoomed to fit (points are in mm).
const OutlinePreview = ({ contours, className }: Props) => {
  const bounds = outlineBoundsOf(contours);
  if (!bounds) {
    return <div className={className + " flex items-center justify-center text-xs opacity-60"}>No outline</div>;
  }
  const { minX, minY, width, height } = bounds;
  const d = contours
    .flatMap((c) => [c.outline, ...(c.holes ?? [])])
    .map((it) => pathOf(it?.points ?? []))
    .join(" ");
  return (
    <svg
      className={className}
      viewBox={`${minX - PADDING} ${minY - PADDING} ${width + 2 * PADDING} ${height + 2 * PADDING}`}
      preserveAspectRatio="xMidYMid meet"
    >
      <path
        d={d}
        fillRule="evenodd"
        style={{ fill: "var(--tool-fill)" }}
        stroke="currentColor"
        strokeWidth={Math.max(width, height) / 120}
        strokeLinejoin="round"
      />
    </svg>
  );
};

export default OutlinePreview;
