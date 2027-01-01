"use client";

import Point from "@/lib/data/Point";
import { snapPaperCornerInWindow } from "@/lib/image/SnapPaperCorner";
import React, {
  KeyboardEvent,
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
  // Snap new points to the nearest corner of a sheet of paper.
  snapToPaper?: boolean;
};

const LOUPE_SIZE = 180;
const GRAB_RADIUS = 0.025;
const MAX_DOTS = 4000;
const SETTINGS_KEY = "outline-app.cornerPicking";

// How far the marker moves for each pixel the mouse moves while dragging.
const SENSITIVITIES = [1, 0.5, 0.25, 0.1];
// Nudge distances, in pixels of the original image.
const NUDGE_STEPS = [0.25, 1, 5];
const LOUPE_ZOOMS = [3, 6, 12];

type PickerSettings = {
  sensitivity: number;
  nudgeStep: number;
  loupeZoom: number;
};

const DEFAULT_SETTINGS: PickerSettings = {
  sensitivity: 0.25,
  nudgeStep: 1,
  loupeZoom: 6,
};

const loadSettings = (): PickerSettings => {
  try {
    const stored = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}");
    return { ...DEFAULT_SETTINGS, ...stored };
  } catch {
    return DEFAULT_SETTINGS;
  }
};

const clamp = (value: number) => Math.min(1, Math.max(0, value));

type Drag = {
  index: number;
  pointerStart: Point;
  markerStart: Point;
  // The point was created by this click (snapped on release if not dragged).
  added?: boolean;
  moved?: boolean;
};

const fractionLabel = (value: number) =>
  value == 1 ? "1×" : value == 0.5 ? "½×" : value == 0.25 ? "¼×" : `${value}×`;

const ReferencePointPicker = ({ blob, dots, points, onChange, snapToPaper }: Props) => {
  const imageRef = useRef<HTMLImageElement>(null);
  const loupeRef = useRef<HTMLCanvasElement>(null);
  const [url, setUrl] = useState<string>();
  const [size, setSize] = useState<{ width: number; height: number }>();
  const [hover, setHover] = useState<Point>();
  const [drag, setDrag] = useState<Drag>();
  const [selected, setSelected] = useState<number>();
  const [settings, setSettings] = useState<PickerSettings>(DEFAULT_SETTINGS);
  const [snapMessage, setSnapMessage] = useState<string>();

  // Moves `point` onto the paper corner near it, if one is found.
  const snappedToPaper = useCallback(
    (point: Point, all: Point[]): Point | undefined => {
      const image = imageRef.current;
      if (!image || !size) return;
      const radius = Math.max(40, Math.round(0.03 * Math.max(size.width, size.height)));
      const px = point.x * size.width;
      const py = point.y * size.height;
      const x0 = Math.max(0, Math.round(px - radius));
      const y0 = Math.max(0, Math.round(py - radius));
      const w = Math.min(size.width, Math.round(px + radius)) - x0;
      const h = Math.min(size.height, Math.round(py + radius)) - y0;
      if (w < 10 || h < 10) return;
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) return;
      context.drawImage(image, x0, y0, w, h, 0, 0, w, h);
      const { data } = context.getImageData(0, 0, w, h);
      // Outward = from the middle of the sheet (or of the photo) to the click.
      const others = all.filter((it) => it != point);
      const centre =
        others.length >= 3
          ? {
              x: (others.reduce((a, it) => a + it.x, 0) + point.x) / (others.length + 1),
              y: (others.reduce((a, it) => a + it.y, 0) + point.y) / (others.length + 1),
            }
          : { x: 0.5, y: 0.5 };
      let ox = (point.x - centre.x) * size.width;
      let oy = (point.y - centre.y) * size.height;
      const length = Math.hypot(ox, oy) || 1;
      ox /= length;
      oy /= length;
      const corner = snapPaperCornerInWindow(data, w, h, { x: ox, y: oy });
      if (!corner) return;
      return { x: (x0 + corner.x) / size.width, y: (y0 + corner.y) / size.height };
    },
    [size]
  );

  const snapAll = () => {
    let snapped = 0;
    const result = points.map((it) => {
      const moved = snappedToPaper(it, points);
      if (moved) snapped++;
      return moved ?? it;
    });
    onChange(result);
    setSnapMessage(
      snapped == points.length
        ? "All corners snapped to the paper."
        : `${snapped} of ${points.length} corners snapped; place the others by hand.`
    );
  };

  useEffect(() => setSettings(loadSettings()), []);

  const updateSettings = (change: Partial<PickerSettings>) => {
    setSettings((current) => {
      const updated = { ...current, ...change };
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  useEffect(() => {
    if (!blob) return;
    const objectUrl = URL.createObjectURL(blob);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [blob]);

  useEffect(() => {
    if (selected != undefined && selected >= points.length) {
      setSelected(points.length > 0 ? points.length - 1 : undefined);
    }
  }, [points.length, selected]);

  const normalizedOf = (event: PointerEvent<Element>): Point | undefined => {
    const image = imageRef.current;
    if (!image) return;
    const rect = image.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height,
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

  // While dragging, the loupe follows the marker, not the mouse: at low
  // sensitivity the two drift apart.
  const loupePoint =
    drag != undefined
      ? points[drag.index]
      : hover ?? (selected != undefined ? points[selected] : undefined);

  // Where the floating loupe sits (fractions of the photo) and how it is
  // shifted: centred while dragging, otherwise beside the corner, towards
  // the middle of the photo so it stays inside the picture.
  const loupeAnchor = drag != undefined ? points[drag.index] : selected != undefined ? points[selected] : undefined;
  const loupeShown = !!loupeAnchor;
  const loupeOffset =
    drag != undefined
      ? "translate(-50%, -50%)"
      : `translate(${(loupeAnchor?.x ?? 0) > 0.5 ? "calc(-100% - 24px)" : "24px"}, ${(loupeAnchor?.y ?? 0) > 0.5 ? "calc(-100% - 24px)" : "24px"})`;

  const drawLoupe = useCallback(
    (point?: Point) => {
      const canvas = loupeRef.current;
      const image = imageRef.current;
      if (!canvas || !image || !point || !size) return;
      const context = canvas.getContext("2d");
      if (!context) return;
      const source = LOUPE_SIZE / settings.loupeZoom;
      const sx = point.x * size.width - source / 2;
      const sy = point.y * size.height - source / 2;
      context.imageSmoothingEnabled = settings.loupeZoom < 6;
      context.fillStyle = "#808080";
      context.fillRect(0, 0, LOUPE_SIZE, LOUPE_SIZE);
      context.drawImage(image, sx, sy, source, source, 0, 0, LOUPE_SIZE, LOUPE_SIZE);
      // Other markers that fall inside the loupe.
      points.forEach((it, index) => {
        const x = (it.x * size.width - sx) * settings.loupeZoom;
        const y = (it.y * size.height - sy) * settings.loupeZoom;
        if (x < 0 || y < 0 || x > LOUPE_SIZE || y > LOUPE_SIZE) return;
        context.strokeStyle = index == selected ? "#f59e0b" : "#DA4167";
        context.lineWidth = 1.5;
        context.beginPath();
        context.arc(x, y, 6, 0, Math.PI * 2);
        context.stroke();
      });
      context.strokeStyle = "#DA4167";
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(LOUPE_SIZE / 2, 0);
      context.lineTo(LOUPE_SIZE / 2, LOUPE_SIZE);
      context.moveTo(0, LOUPE_SIZE / 2);
      context.lineTo(LOUPE_SIZE, LOUPE_SIZE / 2);
      context.stroke();
    },
    [size, settings.loupeZoom, points, selected]
  );

  useEffect(() => {
    drawLoupe(loupeAnchor ?? loupePoint);
  }, [loupeAnchor, loupePoint, drawLoupe]);

  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    const raw = normalizedOf(event);
    if (!raw) return;
    const point = { x: clamp(raw.x), y: clamp(raw.y) };
    event.currentTarget.setPointerCapture(event.pointerId);
    (event.currentTarget.parentElement as HTMLElement | null)?.focus();
    let index = nearestPointIndex(point);
    if (index == undefined) {
      if (points.length >= 4) return;
      index = points.length;
      onChange([...points, point]);
      setDrag({ index, pointerStart: raw, markerStart: point, added: true });
    } else {
      setDrag({ index, pointerStart: raw, markerStart: points[index] });
    }
    setSelected(index);
    setHover(undefined);
  };

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const raw = normalizedOf(event);
    if (!raw) return;
    if (drag == undefined) {
      setHover({ x: clamp(raw.x), y: clamp(raw.y) });
      return;
    }
    // Shift slows the drag down a further 4×.
    const factor = settings.sensitivity * (event.shiftKey ? 0.25 : 1);
    const moved = {
      x: clamp(drag.markerStart.x + (raw.x - drag.pointerStart.x) * factor),
      y: clamp(drag.markerStart.y + (raw.y - drag.pointerStart.y) * factor),
    };
    if (!drag.moved && Math.hypot(raw.x - drag.pointerStart.x, raw.y - drag.pointerStart.y) > 0.004) {
      setDrag({ ...drag, moved: true });
    }
    onChange(points.map((it, i) => (i == drag.index ? moved : it)));
  };

  const onPointerUp = (event: PointerEvent<SVGSVGElement>) => {
    event.currentTarget.releasePointerCapture(event.pointerId);
    // A new point placed with a plain click snaps to the paper corner.
    if (snapToPaper && drag?.added && !drag.moved) {
      const point = points[drag.index];
      const snapped = point && snappedToPaper(point, points);
      if (snapped) {
        onChange(points.map((it, i) => (i == drag.index ? snapped : it)));
        setSnapMessage(`Corner ${drag.index + 1} snapped to the paper.`);
      } else {
        setSnapMessage(`No paper corner found near corner ${drag.index + 1}; place it by hand.`);
      }
    }
    setDrag(undefined);
  };

  const nudge = (dx: number, dy: number, multiplier = 1) => {
    if (selected == undefined || !size) return;
    const step = settings.nudgeStep * multiplier;
    onChange(
      points.map((it, i) =>
        i == selected
          ? {
              x: clamp(it.x + (dx * step) / size.width),
              y: clamp(it.y + (dy * step) / size.height),
            }
          : it
      )
    );
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const directions: { [key: string]: [number, number] } = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    };
    const direction = directions[event.key];
    if (direction) {
      event.preventDefault();
      nudge(direction[0], direction[1], event.shiftKey ? 10 : 1);
      return;
    }
    const number = Number.parseInt(event.key);
    if (number >= 1 && number <= points.length) {
      event.preventDefault();
      setSelected(number - 1);
      return;
    }
    if (event.key == "Tab" && points.length > 0 && !event.ctrlKey) {
      // Cycle through corners; leave the picker after the last one.
      const next = (selected ?? -1) + (event.shiftKey ? -1 : 1);
      if (next >= 0 && next < points.length) {
        event.preventDefault();
        setSelected(next);
      }
    }
  };

  const polygon = useMemo(() => {
    if (!size || points.length < 2) return "";
    const ordered = orderedForDisplay(points);
    return ordered
      .map((it) => `${it.x * size.width},${it.y * size.height}`)
      .join(" ");
  }, [points, size]);

  const markerRadius = size ? Math.max(size.width, size.height) * 0.008 : 1;
  const selectedPoint = selected != undefined ? points[selected] : undefined;

  const smallButton =
    "px-2 py-0.5 text-sm rounded-md border border-black dark:border-white disabled:opacity-40";
  const arrowButton =
    "w-8 h-7 text-sm rounded-md border border-black dark:border-white disabled:opacity-40";
  const choiceButton = (active: boolean) =>
    "px-2 py-0.5 text-xs rounded-md border " +
    (active
      ? "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white"
      : "border-black/30");

  return (
    <div
      className="flex flex-col gap-2 outline-none focus-visible:ring-2 ring-blue rounded"
      tabIndex={0}
      onKeyDown={onKeyDown}
      id="reference-point-picker-root"
    >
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
            onPointerLeave={() => drag == undefined && setHover(undefined)}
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
            {points.map((it, index) => {
              const isSelected = index == selected;
              const color = isSelected ? "#f59e0b" : "#DA4167";
              return (
                <g key={index}>
                  <circle
                    cx={it.x * size.width}
                    cy={it.y * size.height}
                    r={markerRadius * (isSelected ? 1.3 : 1)}
                    fill="none"
                    stroke={color}
                    strokeWidth={markerRadius / 3}
                  />
                  <text
                    x={it.x * size.width + markerRadius * 1.6}
                    y={it.y * size.height - markerRadius * 1.6}
                    fill={color}
                    fontSize={markerRadius * 3}
                    fontWeight="bold"
                  >
                    {index + 1}
                  </text>
                </g>
              );
            })}
          </svg>
        )}
        {/* The loupe floats over the photo: centred on the corner while it is
            dragged, beside the selected corner otherwise, so the photo never
            has to be scrolled to see it. */}
        {size && (
          <canvas
            ref={loupeRef}
            width={LOUPE_SIZE}
            height={LOUPE_SIZE}
            id="corner-loupe"
            className="absolute pointer-events-none border-2 border-black dark:border-white rounded-full bg-gray shadow-lg"
            style={{
              width: LOUPE_SIZE / 1.2,
              height: LOUPE_SIZE / 1.2,
              display: loupeShown ? "block" : "none",
              left: `${(loupeAnchor?.x ?? 0) * 100}%`,
              top: `${(loupeAnchor?.y ?? 0) * 100}%`,
              transform: loupeOffset,
            }}
          />
        )}
      </div>

      <div className="flex flex-row items-center gap-2 flex-wrap">
        {snapMessage && (
          <p className="w-full text-xs opacity-70 order-last" id="snap-status">
            {snapMessage}
          </p>
        )}
        <p className="grow text-sm" id="corner-picker-status">
          {points.length < 4
            ? `Click corner ${points.length + 1} of 4.`
            : "All 4 corners set."}{" "}
          {selectedPoint && size
            ? `Corner ${selected! + 1} selected at ${(selectedPoint.x * size.width).toFixed(2)}, ${(selectedPoint.y * size.height).toFixed(2)} px.`
            : ""}
        </p>
        {snapToPaper && (
          <button
            id="snap-to-paper"
            type="button"
            className={smallButton}
            onClick={snapAll}
            disabled={points.length == 0}
            title="Move each corner onto the nearest corner of the paper"
          >
            Snap to paper
          </button>
        )}
        <button
          type="button"
          className={smallButton}
          onClick={() => onChange(points.slice(0, -1))}
          disabled={points.length == 0}
        >
          Undo
        </button>
        <button
          type="button"
          className={smallButton}
          onClick={() => {
            onChange([]);
            setSelected(undefined);
          }}
          disabled={points.length == 0}
        >
          Clear
        </button>
      </div>

      <div className="flex flex-row gap-3 items-start">
        <div className="flex flex-col gap-2 grow">
          <div className="flex flex-row flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <div className="flex flex-row items-center gap-1" id="drag-sensitivity">
              <span className="mr-1">Drag speed</span>
              {SENSITIVITIES.map((it) => (
                <button
                  key={it}
                  type="button"
                  className={choiceButton(settings.sensitivity == it)}
                  onClick={() => updateSettings({ sensitivity: it })}
                >
                  {fractionLabel(it)}
                </button>
              ))}
            </div>
            <div className="flex flex-row items-center gap-1" id="loupe-zoom">
              <span className="mr-1">Loupe</span>
              {LOUPE_ZOOMS.map((it) => (
                <button
                  key={it}
                  type="button"
                  className={choiceButton(settings.loupeZoom == it)}
                  onClick={() => updateSettings({ loupeZoom: it })}
                >
                  {it}×
                </button>
              ))}
            </div>
            <div className="flex flex-row items-center gap-1" id="nudge-step">
              <span className="mr-1">Nudge</span>
              {NUDGE_STEPS.map((it) => (
                <button
                  key={it}
                  type="button"
                  className={choiceButton(settings.nudgeStep == it)}
                  onClick={() => updateSettings({ nudgeStep: it })}
                >
                  {it} px
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-row items-center gap-3">
            <div className="grid grid-cols-[2rem_2rem_2rem] gap-0.5 shrink-0" id="nudge-buttons">
              <span />
              <button type="button" aria-label="Nudge up" className={arrowButton} disabled={selected == undefined} onClick={() => nudge(0, -1)}>↑</button>
              <span />
              <button type="button" aria-label="Nudge left" className={arrowButton} disabled={selected == undefined} onClick={() => nudge(-1, 0)}>←</button>
              <button type="button" aria-label="Nudge down" className={arrowButton} disabled={selected == undefined} onClick={() => nudge(0, 1)}>↓</button>
              <button type="button" aria-label="Nudge right" className={arrowButton} disabled={selected == undefined} onClick={() => nudge(1, 0)}>→</button>
            </div>
            <p className="text-xs text-muted grow">
              Click a corner to select it, then use the arrow buttons or the
              keyboard arrow keys (Shift = 10× step). Keys 1–4 or Tab switch
              corners. Dragging moves the marker at the chosen drag speed; hold
              Shift while dragging for 4× finer control.
            </p>
          </div>
        </div>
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
