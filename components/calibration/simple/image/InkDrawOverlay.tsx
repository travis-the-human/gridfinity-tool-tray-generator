"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import ContourPoints from "@/lib/data/contour/ContourPoints";
import { across, along, toolAxisOf } from "@/lib/data/contour/ToolZones";
import { InkEditor } from "../../ResultContext";
import {
  InkPoint,
  InkStroke,
  InkTool,
  isEraseStroke,
  isLineStroke,
  lineStrokeOf,
  simplifyPath,
  strokePointsOf,
  withEndpointMoved,
} from "@/lib/opencv/trace/InkStroke";

// High-contrast colours: bright cyan with a dark edge shows on light paper,
// dark wood and coloured marker alike.
const INK = "#00e5ff";
const EDGE = "#111111";
const SELECTED = "#ff9f1c";

type Props = {
  // Size of the displayed image in pixels (the squared-up page).
  width: number;
  height: number;
  editor: InkEditor;
  // The traced outline (image pixels), for the tool axis line.
  outline?: ContourPoints[];
};

type HandleDrag = { index: number; end: 0 | 1; point: InkPoint };

const pathOf = (points: InkPoint[], width: number, height: number) =>
  points.length == 0
    ? ""
    : points.length == 1
    ? `M ${points[0].x * width} ${points[0].y * height} l 0.01 0`
    : points.map((p, i) => `${i == 0 ? "M" : "L"} ${p.x * width} ${p.y * height}`).join(" ");

const InkDrawOverlay = ({ width, height, editor, outline }: Props) => {
  // The tool axis, found from the outline the same way as on the pocket
  // depths page (or set by hand), as a line through the tool's middle.
  const autoAngle = useMemo(() => {
    const rings = (outline ?? []).map((it) => it.points).filter((it) => it.length >= 3);
    return rings.length > 0 ? toolAxisOf(rings) : undefined;
  }, [outline]);
  useEffect(() => {
    if (autoAngle != undefined) editor.onAutoAxis?.(autoAngle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoAngle]);
  const axisLine = useMemo(() => {
    const rings = (outline ?? []).map((it) => it.points).filter((it) => it.length >= 3);
    const angle = editor.axisAngle ?? autoAngle;
    if (rings.length == 0 || angle == undefined) return undefined;
    const points = rings.flat();
    const us = points.map((p) => along(p, angle));
    const vs = points.map((p) => across(p, angle));
    const u0 = Math.min(...us), u1 = Math.max(...us);
    const v = (Math.min(...vs) + Math.max(...vs)) / 2;
    const rad = (angle * Math.PI) / 180;
    const at = (u: number) => ({ x: u * Math.cos(rad) - v * Math.sin(rad), y: u * Math.sin(rad) + v * Math.cos(rad) });
    const margin = (u1 - u0) * 0.08;
    return { a: at(u0 - margin), b: at(u1 + margin) };
  }, [outline, editor.axisAngle, autoAngle]);
  const svgRef = useRef<SVGSVGElement>(null);
  // Image pixels per screen pixel, so handles keep a usable size.
  const [unit, setUnit] = useState(1);
  const [draft, setDraft] = useState<InkPoint[]>();
  const [pendingStart, setPendingStart] = useState<InkPoint>();
  const [handleDrag, setHandleDrag] = useState<HandleDrag>();
  const [hover, setHover] = useState<InkPoint>();
  const downAt = useRef<{ x: number; y: number }>();

  const { tool, strokes, onChange, selected, onSelect } = editor;
  const pixelsPerMm = editor.pixelsPerMm ?? 1;
  const toolWidth = editor.widthMm * pixelsPerMm;

  const measure = () => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (rect && rect.width > 0) setUnit(width / rect.width);
    return rect;
  };
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const observer = new ResizeObserver(() => measure());
    observer.observe(svg);
    measure();
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width]);

  // Changing tool drops a half-drawn line.
  useEffect(() => {
    setPendingStart(undefined);
    setDraft(undefined);
  }, [tool]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target && (target.tagName == "INPUT" || target.tagName == "TEXTAREA" || target.isContentEditable)) return;
      if (event.key == "Escape") {
        setPendingStart(undefined);
        setDraft(undefined);
        onSelect(undefined);
      } else if ((event.key == "Delete" || event.key == "Backspace") && selected != undefined) {
        event.preventDefault();
        onChange(strokes.filter((_, i) => i != selected));
        onSelect(undefined);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, strokes, onChange, onSelect]);

  const pointOf = (event: React.PointerEvent): InkPoint => {
    const rect = measure() ?? svgRef.current!.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),
    };
  };

  const commit = (stroke: InkStroke) => {
    onChange([...strokes, stroke]);
    onSelect(tool == InkTool.LINE ? strokes.length : undefined);
  };

  const onPointerDown = (event: React.PointerEvent) => {
    if (!tool || event.button != 0) return;
    event.preventDefault();
    (event.currentTarget as Element).setPointerCapture(event.pointerId);
    const point = pointOf(event);
    downAt.current = { x: event.clientX, y: event.clientY };
    if (tool == InkTool.LINE && pendingStart) {
      commit(lineStrokeOf(pendingStart, point, editor.widthMm));
      setPendingStart(undefined);
      downAt.current = undefined;
      return;
    }
    setDraft([point]);
  };

  const onPointerMove = (event: React.PointerEvent) => {
    const point = pointOf(event);
    setHover(point);
    if (!draft) return;
    if (tool == InkTool.LINE) {
      setDraft([draft[0], point]);
      return;
    }
    const last = draft[draft.length - 1];
    // Keep a point every ~2 screen pixels.
    if (Math.hypot((point.x - last.x) * width, (point.y - last.y) * height) >= 2 * unit) {
      setDraft([...draft, point]);
    }
  };

  const onPointerUp = (event: React.PointerEvent) => {
    if (!draft || !tool) return;
    const point = pointOf(event);
    const moved = downAt.current
      ? Math.hypot(event.clientX - downAt.current.x, event.clientY - downAt.current.y)
      : 0;
    if (tool == InkTool.LINE) {
      if (moved > 4) {
        commit(lineStrokeOf(draft[0], point, editor.widthMm));
      } else {
        // A click: the line ends at the next click.
        setPendingStart(draft[0]);
      }
    } else {
      const points = simplifyPath([...draft, point], (0.4 * unit) / width, height / width);
      commit({ kind: tool, points: moved > 2 ? points : [draft[0]], width: editor.widthMm });
    }
    setDraft(undefined);
  };

  // End handles of straight lines.
  const startHandleDrag = (index: number, end: 0 | 1) => (event: React.PointerEvent) => {
    if (event.button != 0) return;
    event.stopPropagation();
    event.preventDefault();
    (event.currentTarget as Element).setPointerCapture(event.pointerId);
    onSelect(index);
    setHandleDrag({ index, end, point: strokePointsOf(strokes[index])[end] });
  };
  const moveHandle = (event: React.PointerEvent) => {
    if (!handleDrag) return;
    event.stopPropagation();
    setHandleDrag({ ...handleDrag, point: pointOf(event) });
  };
  const endHandleDrag = (event: React.PointerEvent) => {
    if (!handleDrag) return;
    event.stopPropagation();
    const { index, end, point } = handleDrag;
    onChange(strokes.map((s, i) => (i == index ? withEndpointMoved(s, end, point) : s)));
    setHandleDrag(undefined);
  };

  const shown = strokes.map((stroke, index) =>
    handleDrag && handleDrag.index == index
      ? withEndpointMoved(stroke, handleDrag.end, handleDrag.point)
      : stroke
  );
  const draftStroke: InkStroke | undefined = draft
    ? { kind: tool, points: draft, width: editor.widthMm }
    : undefined;
  const edge = 1.5 * unit;
  const handleRadius = 6 * unit;

  const strokeElement = (stroke: InkStroke, key: string | number, index?: number) => {
    const d = pathOf(strokePointsOf(stroke), width, height);
    const w = Math.max(unit, stroke.width * pixelsPerMm);
    const isSelected = index != undefined && index == selected;
    // Without a tool, clicking a stroke selects it (Delete removes it).
    const selectable = index != undefined && !tool;
    return (
      <g
        key={key}
        className={selectable ? "ink-handle" : undefined}
        style={{ pointerEvents: selectable ? "stroke" : "none", cursor: selectable ? "pointer" : undefined }}
        onPointerDown={
          selectable
            ? (event) => {
                event.stopPropagation();
                onSelect(index);
              }
            : undefined
        }
        data-stroke-index={index}
      >
        {selectable && (
          <path d={d} stroke="transparent" strokeWidth={w + 12 * unit} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        )}
        {isSelected && (
          <path d={d} stroke={SELECTED} strokeWidth={w + 6 * unit} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.8} />
        )}
        {isEraseStroke(stroke) ? (
          <>
            <path d={d} stroke={EDGE} strokeWidth={w + 2 * edge} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.45} />
            <path d={d} stroke="#ffffff" strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.85} />
          </>
        ) : (
          <>
            <path d={d} stroke={EDGE} strokeWidth={w + 2 * edge} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <path d={d} stroke={INK} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
      </g>
    );
  };

  return (
    <svg
      ref={svgRef}
      id="ink-draw-overlay"
      className={"absolute inset-0 w-full h-full " + (tool ? "ink-editing" : "")}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      style={{
        pointerEvents: tool ? "all" : "none",
        cursor: tool == InkTool.LINE ? "crosshair" : tool ? "none" : undefined,
        touchAction: tool ? "none" : undefined,
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={() => setHover(undefined)}
    >
      {axisLine && (
        <line
          id="tool-axis-line"
          x1={axisLine.a.x}
          y1={axisLine.a.y}
          x2={axisLine.b.x}
          y2={axisLine.b.y}
          stroke="#7d7d7d"
          strokeWidth={Math.max(1, (editor.pixelsPerMm ?? 1) * 0.4)}
          strokeDasharray={`${Math.max(4, (editor.pixelsPerMm ?? 1) * 3)} ${Math.max(3, (editor.pixelsPerMm ?? 1) * 2)}`}
          pointerEvents="none"
        />
      )}
      {shown.map((stroke, index) => strokeElement(stroke, index, index))}
      {draftStroke && strokeElement(draftStroke, "draft")}
      {pendingStart && (
        <circle
          id="ink-pending-start"
          cx={pendingStart.x * width}
          cy={pendingStart.y * height}
          r={handleRadius}
          fill={INK}
          stroke={EDGE}
          strokeWidth={edge}
          style={{ pointerEvents: "none" }}
        />
      )}
      {shown.map((stroke, index) =>
        isLineStroke(stroke)
          ? strokePointsOf(stroke).slice(0, 2).map((p, end) => (
              <circle
                key={`h${index}-${end}`}
                className="ink-handle ink-endpoint"
                data-stroke-index={index}
                data-end={end}
                cx={p.x * width}
                cy={p.y * height}
                r={handleRadius}
                fill={index == selected ? SELECTED : "#ffffff"}
                stroke={EDGE}
                strokeWidth={edge}
                style={{ pointerEvents: "all", cursor: "move" }}
                onPointerDown={startHandleDrag(index, end as 0 | 1)}
                onPointerMove={moveHandle}
                onPointerUp={endHandleDrag}
              />
            ))
          : null
      )}
      {hover && (tool == InkTool.PENCIL || tool == InkTool.ERASER) && (
        <circle
          cx={hover.x * width}
          cy={hover.y * height}
          r={Math.max(unit, toolWidth / 2)}
          fill={tool == InkTool.ERASER ? "rgba(255,255,255,0.35)" : "rgba(0,229,255,0.25)"}
          stroke={EDGE}
          strokeWidth={edge}
          style={{ pointerEvents: "none" }}
        />
      )}
    </svg>
  );
};

export default InkDrawOverlay;
