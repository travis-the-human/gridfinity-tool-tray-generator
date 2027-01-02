"use client";

import React, { useMemo, useRef, useState } from "react";
import Modal from "@/components/Modal";
import Button from "@/components/Button";
import Point from "@/lib/data/Point";
import Item from "@/lib/replicad/model/Item";
import ItemType from "@/lib/replicad/model/ItemType";
import Contour from "@/lib/replicad/model/item/contour/Contour";
import Gridfinity, {
  depthLimitTextOf,
  maxCutoutDepthOf,
} from "@/lib/replicad/model/item/gridfinity/Gridfinity";
import CutoutParams, {
  defaultCutoutParams,
  fingerHoleSettingsOf,
} from "@/lib/replicad/model/item/contour/CutoutParams";
import { useModelDataContext } from "@/components/editor/ModelDataContext";
import { forModelData } from "@/lib/replicad/model/ForModelData";
import EditorHistoryType from "@/components/editor/history/EditorHistoryType";
import { queryContourList } from "@/lib/data/contour/ContourPoints";
import { offsetPolygon } from "@/lib/replicad/draw/PolygonOffset";
import { organizerFrameOf, toOrganizerFrame, worldChildrenOf } from "@/lib/replicad/model/item/GroupFrames";

type Props = {
  itemId: string;
  onClose: () => void;
};

type Organizer = Item & Gridfinity;
type Cutout = Item & Contour;

// Organizer bins are drawn centred on their own origin; this matches the
// clearance used for the bin footprint.
const BIN_CLEARANCE = 0.5;

// Item rotations are stored in degrees.
const rotationOf = (item: Item) => ((item.rotation?.z ?? 0) * Math.PI) / 180;

// Contour-local point -> organizer frame (rotate about Z, then translate).
const toOrganizer = (item: Item, p: Point): Point => {
  const a = rotationOf(item);
  const t = item.translation ?? { x: 0, y: 0, z: 0 };
  return {
    x: p.x * Math.cos(a) - p.y * Math.sin(a) + t.x,
    y: p.x * Math.sin(a) + p.y * Math.cos(a) + t.y,
  };
};

const toLocal = (item: Item, p: Point): Point => {
  const a = -rotationOf(item);
  const t = item.translation ?? { x: 0, y: 0, z: 0 };
  const x = p.x - t.x;
  const y = p.y - t.y;
  return { x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) };
};

const pocketOutlineOf = (item: Cutout): Point[] => {
  if (!item.points || item.points.length == 0) return [];
  const outer = queryContourList(item.points).findLargestContourOf().contour.points;
  const clearance = item.cutout?.clearance ?? 0;
  return clearance != 0 ? offsetPolygon(outer, clearance) : outer;
};

const pathOf = (points: Point[]) =>
  points.length == 0
    ? ""
    : "M" + points.map((it) => `${it.x.toFixed(2)} ${(-it.y).toFixed(2)}`).join(" L") + " Z";

// Pop-up for placing finger holes: a top view of the organizer with the
// cutouts in it. Click anywhere in the organizer to add a hole there, click a
// hole to remove it. Only the hole size and its depth below the pocket floor
// can be set.
const FingerHoleDialog = ({ itemId, onClose }: Props) => {
  const { modelData, setModelData } = useModelDataContext();
  const query = forModelData(modelData);
  const item = query.findById(itemId) as Cutout | undefined;
  // A tool pocket in a group is drawn where it sits in the organizer.
  const placed = organizerFrameOf(itemId, query.findParentId, (id) => query.findById(id));
  const organizer = placed?.organizer as Organizer | undefined;
  const world = item && placed ? toOrganizerFrame(item, placed.frame) : item;
  const svgRef = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<Point>();

  const cutout: CutoutParams = item?.cutout ?? defaultCutoutParams();
  const holes = fingerHoleSettingsOf(cutout);

  const binWidth = organizer
    ? organizer.params.xSize * organizer.params.gridSize - BIN_CLEARANCE
    : 100;
  const binLength = organizer
    ? organizer.params.ySize * organizer.params.gridSize - BIN_CLEARANCE
    : 100;

  const outlines = useMemo(() => {
    const children = (organizer ? worldChildrenOf(organizer) : [item]).filter(
      (it): it is Cutout => !!it && it.type == ItemType.Contour
    );
    return children.map((child) => ({
      id: child.id,
      path: pathOf(pocketOutlineOf(child).map((p) => toOrganizer(child, p))),
    }));
  }, [organizer, item]);

  if (!item) return null;

  const update = (changes: Partial<CutoutParams>) => {
    const updated = { ...item, cutout: { ...cutout, ...changes } };
    setModelData(query.updateItem(updated), EditorHistoryType.OBJ_UPDATED, item.id);
  };

  const pointerOf = (event: React.MouseEvent): Point | undefined => {
    const svg = svgRef.current;
    if (!svg) return undefined;
    const matrix = svg.getScreenCTM();
    if (!matrix) return undefined;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return { x: p.x, y: -p.y };
  };

  const insideBin = (p: Point) =>
    Math.abs(p.x) <= binWidth / 2 && Math.abs(p.y) <= binLength / 2;

  const onClick = (event: React.MouseEvent) => {
    const p = pointerOf(event);
    if (!p || !insideBin(p)) return;
    const local = toLocal(world!, p);
    const round = (v: number) => Math.round(v * 10) / 10;
    update({ fingerHoles: [...holes.positions, { x: round(local.x), y: round(local.y) }] });
  };

  const removeHole = (index: number) => {
    update({ fingerHoles: holes.positions.filter((_, i) => i != index) });
  };

  // How far below the pocket floor the holes can really go.
  const maxDepth = organizer ? maxCutoutDepthOf(organizer) : undefined;
  const pocketDepth = maxDepth != undefined ? Math.min(item.height, maxDepth) : item.height;
  const room = maxDepth != undefined ? Math.max(0, maxDepth - pocketDepth) : undefined;
  const limited = room != undefined && holes.depth > room + 1e-6;

  const margin = 6;
  const r = holes.diameter / 2;

  return (
    <Modal isOpen={true} onClose={onClose} wide>
      <div id="finger-hole-dialog" className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Finger holes for {item.name}</h2>
        <p className="text-sm">
          Click anywhere in the organizer to add a round finger hole there;
          click a hole to remove it. Each hole goes from the top down to below
          the pocket floor, so a finger can get beside and under the tool.
        </p>
        <svg
          ref={svgRef}
          id="finger-hole-view"
          className="w-full max-h-[55vh] border border-black/20 rounded-md bg-white cursor-crosshair"
          viewBox={`${-binWidth / 2 - margin} ${-binLength / 2 - margin} ${binWidth + 2 * margin} ${binLength + 2 * margin}`}
          onClick={onClick}
          onMouseMove={(event) => setHover(pointerOf(event))}
          onMouseLeave={() => setHover(undefined)}
        >
          <rect
            x={-binWidth / 2}
            y={-binLength / 2}
            width={binWidth}
            height={binLength}
            rx={4}
            style={{ fill: "var(--view-floor)", stroke: "var(--view-edge)" }}
            strokeWidth={0.6}
          />
          {outlines.map((it) => (
            <path
              key={it.id}
              d={it.path}
              style={it.id == item.id ? { fill: "var(--tool-fill)", stroke: "var(--view-selected)" } : { fill: "var(--part-top)", stroke: "var(--view-edge)" }}
              strokeWidth={it.id == item.id ? 0.6 : 0.4}
            />
          ))}
          {holes.positions.map((p, i) => {
            const c = toOrganizer(world!, p);
            return (
              <circle
                key={i}
                className="finger-hole"
                cx={c.x}
                cy={-c.y}
                r={r}
                strokeWidth={0.6}
                onClick={(event) => {
                  event.stopPropagation();
                  removeHole(i);
                }}
                style={{ cursor: "pointer", fill: "color-mix(in srgb, var(--warning) 25%, transparent)", stroke: "var(--warning)" }}
              />
            );
          })}
          {hover && insideBin(hover) && (
            <circle
              cx={hover.x}
              cy={-hover.y}
              r={r}
              fill="none"
              style={{ stroke: "var(--warning)" }}
              strokeWidth={0.4}
              strokeDasharray="1.5 1"
              pointerEvents="none"
            />
          )}
        </svg>
        <div className="flex flex-row flex-wrap gap-4 items-end">
          <label className="flex flex-col text-sm">
            Hole diameter (mm)
            <input
              id="hole-diameter"
              className="field-input min-h-0 px-2 py-1 w-32"
              type="number"
              min={2}
              max={200}
              step={0.5}
              value={holes.diameter}
              onChange={(event) => {
                const value = Number.parseFloat(event.target.value);
                if (Number.isFinite(value) && value > 0) update({ holeDiameter: value });
              }}
            />
          </label>
          <label className="flex flex-col text-sm">
            Depth below the pocket floor (mm)
            <input
              id="hole-depth"
              className="field-input min-h-0 px-2 py-1 w-32"
              type="number"
              min={0}
              max={200}
              step={0.5}
              value={holes.depth}
              onChange={(event) => {
                const value = Number.parseFloat(event.target.value);
                if (Number.isFinite(value) && value >= 0) update({ holeDepth: value });
              }}
            />
          </label>
          <span id="finger-hole-count" className="text-sm">
            {holes.positions.length == 0
              ? "No finger pockets yet."
              : `${holes.positions.length} finger pocket${holes.positions.length == 1 ? "" : "s"}.`}
          </span>
          {holes.positions.length > 0 && (
            <Button size="medium" style="secondary" type="button" onClick={() => update({ fingerHoles: [] })}>
              Remove all
            </Button>
          )}
        </div>
        {limited && organizer && (
          <p id="finger-hole-floor" className="text-sm text-red">
            {depthLimitTextOf(organizer, organizer.name)} With the pocket{" "}
            {pocketDepth.toFixed(1)} mm deep,{" "}
            {room! > 0
              ? `the holes go ${room!.toFixed(1)} mm below the pocket floor instead of ${holes.depth} mm.`
              : "the holes stop at the pocket floor."}
          </p>
        )}
        <div className="flex flex-row justify-end">
          <Button id="finger-hole-done" size="medium" type="button" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default FingerHoleDialog;
