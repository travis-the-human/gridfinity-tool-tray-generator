"use client";

import Point from "@/lib/data/Point";
import React, {
  PointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type Props = {
  blob?: Blob;
  dots?: Point[];
  points: Point[];
  onChange: (points: Point[]) => void;
};

const LOUPE_SIZE = 160;
const LOUPE_SOURCE_PIXELS = 48;
const GRAB_RADIUS = 0.025;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

const MAX_DOTS = 4000;

const ReferencePointPicker = ({ blob, dots, points, onChange }: Props) => {
  const imageRef = useRef<HTMLImageElement>(null);
  const loupeRef = useRef<HTMLCanvasElement>(null);
  const [url, setUrl] = useState<string>();
  const [size, setSize] = useState<{ width: number; height: number }>();
  const [hover, setHover] = useState<Point>();
  const [dragIndex, setDragIndex] = useState<number>();

  useEffect(() => {
    if (!blob) return;
    const objectUrl = URL.createObjectURL(blob);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [blob]);

  const normalizedOf = (event: PointerEvent<Element>): Point | undefined => {
    const image = imageRef.current;
    if (!image) return;
    const rect = image.getBoundingClientRect();
    return {
      x: clamp((event.clientX - rect.left) / rect.width),
      y: clamp((event.clientY - rect.top) / rect.height),
    };
  };

  const nearestPointIndex = (point: Point) => {
    const aspect = size ? size.width / size.height : 1;
    let best: number | undefined;
    let bestDistance = GRAB_RADIUS;
    points.forEach((it, index) => {
      const distance = Math.hypot((it.x - point.x) * aspect, it.y - point.y);
      if (distance < bestDistance) {
        best = index;
        bestDistance = distance;
      }
    });
    return best;
  };

  const drawLoupe = useCallback(
    (point?: Point) => {
      const canvas = loupeRef.current;
      const image = imageRef.current;
      if (!canvas || !image || !point || !size) return;
      const context = canvas.getContext("2d");
      if (!context) return;
      const sx = point.x * size.width - LOUPE_SOURCE_PIXELS / 2;
      const sy = point.y * size.height - LOUPE_SOURCE_PIXELS / 2;
      context.imageSmoothingEnabled = false;
      context.fillStyle = "#808080";
      context.fillRect(0, 0, LOUPE_SIZE, LOUPE_SIZE);
      context.drawImage(
        image,
        sx,
        sy,
        LOUPE_SOURCE_PIXELS,
        LOUPE_SOURCE_PIXELS,
        0,
        0,
        LOUPE_SIZE,
        LOUPE_SIZE
      );
      context.strokeStyle = "#DA4167";
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(LOUPE_SIZE / 2, 0);
      context.lineTo(LOUPE_SIZE / 2, LOUPE_SIZE);
      context.moveTo(0, LOUPE_SIZE / 2);
      context.lineTo(LOUPE_SIZE, LOUPE_SIZE / 2);
      context.stroke();
    },
    [size]
  );

  useEffect(() => {
    drawLoupe(hover);
  }, [hover, drawLoupe]);

  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    const point = normalizedOf(event);
    if (!point) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const index = nearestPointIndex(point);
    if (index != undefined) {
      setDragIndex(index);
    } else if (points.length < 4) {
      onChange([...points, point]);
      setDragIndex(points.length);
    }
    setHover(point);
  };

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const point = normalizedOf(event);
    if (!point) return;
    setHover(point);
    if (dragIndex != undefined) {
      onChange(points.map((it, i) => (i == dragIndex ? point : it)));
    }
  };

  const onPointerUp = (event: PointerEvent<SVGSVGElement>) => {
    event.currentTarget.releasePointerCapture(event.pointerId);
    setDragIndex(undefined);
  };

  const polygon = useMemo(() => {
    if (!size || points.length < 2) return "";
    const ordered = orderedForDisplay(points);
    return ordered
      .map((it) => `${it.x * size.width},${it.y * size.height}`)
      .join(" ");
  }, [points, size]);

  const markerRadius = size ? Math.max(size.width, size.height) * 0.008 : 1;

  return (
    <div className="flex flex-col gap-2">
      <div className="relative select-none touch-none">
        {url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={imageRef}
            src={url}
            alt="Photo for picking reference points"
            className="w-full h-auto block"
            onLoad={(e) =>
              setSize({
                width: e.currentTarget.naturalWidth,
                height: e.currentTarget.naturalHeight,
              })
            }
          />
        )}
        {size && (
          <svg
            id="reference-point-picker"
            className="absolute inset-0 w-full h-full cursor-crosshair"
            viewBox={`0 0 ${size.width} ${size.height}`}
            preserveAspectRatio="none"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={() => dragIndex == undefined && setHover(undefined)}
          >
            {dots?.slice(0, MAX_DOTS).map((it, index) => (
              <circle
                key={`dot-${index}`}
                cx={it.x * size.width}
                cy={it.y * size.height}
                r={markerRadius * 0.45}
                fill="#1296b6"
                fillOpacity={0.85}
              />
            ))}
            {points.length == 4 ? (
              <polygon
                points={polygon}
                fill="rgba(18,150,182,0.15)"
                stroke="#1296b6"
                strokeWidth={markerRadius / 3}
              />
            ) : (
              <polyline
                points={polygon}
                fill="none"
                stroke="#1296b6"
                strokeWidth={markerRadius / 3}
              />
            )}
            {points.map((it, index) => (
              <g key={index}>
                <circle
                  cx={it.x * size.width}
                  cy={it.y * size.height}
                  r={markerRadius}
                  fill="none"
                  stroke="#DA4167"
                  strokeWidth={markerRadius / 3}
                />
                <text
                  x={it.x * size.width + markerRadius * 1.4}
                  y={it.y * size.height - markerRadius * 1.4}
                  fill="#DA4167"
                  fontSize={markerRadius * 3}
                  fontWeight="bold"
                >
                  {index + 1}
                </text>
              </g>
            ))}
          </svg>
        )}
        {hover && size && (
          <canvas
            ref={loupeRef}
            width={LOUPE_SIZE}
            height={LOUPE_SIZE}
            className="absolute top-2 right-2 border-4 border-black dark:border-white rounded-lg pointer-events-none"
          />
        )}
      </div>
      <div className="flex flex-row items-center gap-2">
        <p className="grow text-sm">
          {points.length < 4
            ? `Click corner ${points.length + 1} of 4. Drag a marker to adjust it.`
            : "All 4 corners set. Drag a marker to adjust it."}
        </p>
        <button
          type="button"
          className="px-3 py-0.5 text-sm rounded-md border border-black dark:border-white"
          onClick={() => onChange(points.slice(0, -1))}
          disabled={points.length == 0}
        >
          Undo
        </button>
        <button
          type="button"
          className="px-3 py-0.5 text-sm rounded-md border border-black dark:border-white"
          onClick={() => onChange([])}
          disabled={points.length == 0}
        >
          Clear
        </button>
      </div>
    </div>
  );
};

// Orders points around their centroid so the outline never self-intersects,
// regardless of the order the user clicked them in.
const orderedForDisplay = (points: Point[]) => {
  if (points.length < 3) return points;
  const cx = points.reduce((a, it) => a + it.x, 0) / points.length;
  const cy = points.reduce((a, it) => a + it.y, 0) / points.length;
  return [...points].sort(
    (a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx)
  );
};

export default ReferencePointPicker;
