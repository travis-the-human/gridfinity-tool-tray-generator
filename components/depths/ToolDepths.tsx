"use client";

import { useLengthUnit } from "@/lib/units/LengthUnit";
import UnitToggle from "../fields/UnitToggle";

import { Dictionary } from "@/app/dictionaries";
import { Context } from "@/context/DetailsContext";
import useNavigationHistory from "@/context/NavigationHistory";
import {
  across,
  along,
  deepestOf,
  rangeAlong,
  suggestedSplitOf,
  toolAxisOf,
  ToolZones,
} from "@/lib/data/contour/ToolZones";
import CommitNumberInput from "@/components/fields/CommitNumberInput";
import StepName from "@/lib/opencv/processor/steps/StepName";
import Point from "@/lib/data/Point";
import { contourPointsOf } from "@/lib/data/contour/ContourPoints";
import { contourItemFromContext } from "@/lib/replicad/model/item/contour/Contour";
import { alignedCutoutOf } from "@/lib/replicad/model/item/contour/AutoAlign";
import { defaultCutoutParams } from "@/lib/replicad/model/item/contour/CutoutParams";
import { defaultGridfinityParams } from "@/lib/replicad/model/item/gridfinity/GridfinityParams";
import { maxCutoutDepthOf } from "@/lib/replicad/model/item/gridfinity/Gridfinity";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useIndexedDB } from "react-indexed-db-hook";
import Button from "../Button";
import PocketPreview from "./PocketPreview";
import Link from "next/link";
import { ZONE_COLORS } from "./ZoneColors";

type Props = {
  dictionary: Dictionary;
};


const round1 = (value: number) => Math.round(value * 10) / 10;

const normalisedAngle = (angle: number) => {
  const rounded = round1(((angle % 180) + 180) % 180);
  return rounded >= 180 ? 0 : rounded;
};

// Smallest standard organizer height (in 7 mm units, solid fill, default
// floor) whose pockets can be this deep.
const organizerUnitsFor = (depth: number) => {
  for (let units = 1; units <= 30; units++) {
    const params = { ...defaultGridfinityParams(), height: units };
    if (maxCutoutDepthOf({ params } as any) >= depth - 1e-6) return units;
  }
  return undefined;
};

const ringsOf = (context: Context): Point[][] =>
  (context.contours ?? []).flatMap((outline) => contourPointsOf(outline).map((it) => it.points));

const largestOutlineIndexOf = (context: Context) => {
  let best = { index: 0, area: -1 };
  (context.contours ?? []).forEach((outline, index) => {
    const xs = outline.outline.points.map((it) => it.x);
    const ys = outline.outline.points.map((it) => it.y);
    const area = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
    if (area > best.area) best = { index, area };
  });
  return best.index;
};

// Starting zones for a tool without saved ones: the axis set while tracing,
// or else found from the outline, one split where it narrows most, every zone at the tool thickness.
const initialZonesOf = (context: Context): ToolZones => {
  const rings = ringsOf(context);
  const depth = context.details?.thickness && context.details.thickness > 0 ? context.details.thickness : 15;
  // An axis set by hand while tracing the tool wins over finding one.
  const traced = (context.settings as any)?.[StepName.TRACE_INK]?.axisAngle as number | undefined;
  const angle = traced ?? toolAxisOf(rings);
  const split = suggestedSplitOf(rings, angle);
  return split == undefined
    ? { angle, splits: [], depths: [depth] }
    : { angle, splits: [round1(split)], depths: [depth, depth] };
};

const ToolDepths = ({ dictionary }: Props) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { getByID, update } = useIndexedDB("details");
  const { getHistory, clearHistory } = useNavigationHistory();
  const [record, setRecord] = useState<Context>();
  const length = useLengthUnit();
  const depthNudge = length.unit == "in" ? 25.4 / 16 : 1;
  const [missing, setMissing] = useState(false);
  const [zones, setZones] = useState<ToolZones>();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const id = Number.parseInt(searchParams.get("id") ?? "");
    if (!Number.isFinite(id)) {
      setMissing(true);
      return;
    }
    getByID(id)
      .then((context: Context) => {
        if (!context || !context.contours || context.contours.length == 0) {
          setMissing(true);
          return;
        }
        setRecord(context);
        setZones(context.zones && context.zones.depths.length > 0 ? context.zones : initialZonesOf(context));
      })
      .catch(() => setMissing(true));
  }, [getByID, searchParams]);

  const rings = useMemo(() => (record ? ringsOf(record) : []), [record]);
  const range = useMemo(
    () => (zones && rings.length > 0 ? rangeAlong(rings, zones.angle) : undefined),
    [rings, zones]
  );

  const setAngle = (angle: number) => {
    if (!zones || !range) return;
    // Splits keep their place as a share of the length.
    const next = normalisedAngle(angle);
    const nextRange = rangeAlong(rings, next);
    const flip = Math.abs(((next - zones.angle + 540) % 360) - 180) < 90;
    const splits = zones.splits
      .map((s) => (s - range.min) / range.length)
      .map((f) => (flip ? 1 - f : f))
      .map((f) => round1(nextRange.min + f * nextRange.length))
      .sort((a, b) => a - b);
    setZones({ ...zones, angle: next, splits, depths: flip ? [...zones.depths].reverse() : zones.depths });
  };

  const nudge = (delta: number) => zones && setAngle(zones.angle + delta);

  const resetAxis = () => {
    if (!zones) return;
    const traced = (record?.settings as any)?.[StepName.TRACE_INK]?.axisAngle as number | undefined;
    setAngle(traced ?? toolAxisOf(rings));
  };

  const setDepth = (index: number, depth: number) => {
    if (!zones || !Number.isFinite(depth)) return;
    const depths = [...zones.depths];
    depths[index] = Math.max(0.5, round1(depth));
    setZones({ ...zones, depths });
  };

  const setSplit = useCallback(
    (index: number, position: number) => {
      setZones((current) => {
        if (!current || !range) return current;
        const low = index == 0 ? range.min + 2 : current.splits[index - 1] + 2;
        const high = index == current.splits.length - 1 ? range.max - 2 : current.splits[index + 1] - 2;
        const splits = [...current.splits];
        splits[index] = round1(Math.min(high, Math.max(low, position)));
        return { ...current, splits };
      });
    },
    [range]
  );

  const addSplit = () => {
    if (!zones || !range) return;
    // In the middle of the longest zone; the new zone copies its depth.
    const edges = [range.min, ...zones.splits, range.max];
    let longest = 0;
    edges.slice(1).forEach((edge, i) => {
      if (edge - edges[i] > edges[longest + 1] - edges[longest]) longest = i;
    });
    const position = round1((edges[longest] + edges[longest + 1]) / 2);
    const splits = [...zones.splits, position].sort((a, b) => a - b);
    const depths = [...zones.depths];
    depths.splice(longest + 1, 0, zones.depths[longest]);
    setZones({ ...zones, splits, depths });
  };

  const removeSplit = (index: number) => {
    if (!zones) return;
    const splits = zones.splits.filter((_, i) => i != index);
    // The two zones on either side merge and keep the deeper depth.
    const depths = [...zones.depths];
    const merged = Math.max(depths[index], depths[index + 1]);
    depths.splice(index, 2, merged);
    setZones({ ...zones, splits, depths });
  };

  const oneDepth = () => {
    if (!zones) return;
    setZones({ ...zones, splits: [], depths: [deepestOf(zones, 15)] });
  };

  const leave = () => {
    const lastRoute = getHistory().pop();
    clearHistory();
    router.push(!lastRoute || lastRoute == "/details" || lastRoute == "/calibration" ? "/contours" : lastRoute);
  };

  const save = () => {
    if (!record || !zones) return;
    setSaving(true);
    update({ ...record, zones }).then(() => {
      setSaving(false);
      leave();
    });
  };

  // The cutout as it will be placed in an organizer, for the 3D preview.
  const previewItem = useMemo(() => {
    if (!record || !zones) return undefined;
    const context = { ...record, zones };
    const item = contourItemFromContext(context, largestOutlineIndexOf(record), deepestOf(zones, 15));
    return { ...alignedCutoutOf(item, (zones.angle * Math.PI) / 180), cutout: defaultCutoutParams() };
  }, [record, zones]);

  if (missing) {
    return (
      <div className="p-4 max-w-xl mx-auto">
        <p className="mb-4">This tool could not be found.</p>
        <Link className="underline" href="/contours">
          Back to Tools
        </Link>
      </div>
    );
  }
  if (!record || !zones || !range) {
    return <div className="p-4">Loading…</div>;
  }

  const deepest = deepestOf(zones, 15);
  const units = organizerUnitsFor(deepest);
  const zoneCount = zones.splits.length + 1;

  return (
    <div id="tool-depths" className="flex flex-col lg:flex-row gap-4 p-4 max-w-7xl mx-auto w-full">
      <div className="flex flex-col gap-3 lg:w-3/5 min-w-0">
        <div>
          <h1 className="text-xl font-semibold">Pocket depths: {record.details?.name || "tool"}</h1>
          <p className="text-sm opacity-80">
            Last step. Split the tool into zones across its length and give each zone its own pocket depth
            (for example a thick handle and a thin shaft). Depths are the pocket depth below the organizer top;
            the clearance around the outline is set later per tool pocket.
          </p>
        </div>
        <PocketPreview item={previewItem} zones={zones} onDepthChange={setDepth}></PocketPreview>
        <TopView rings={rings} zones={zones} onSplitChange={setSplit}></TopView>
      </div>

      <div className="flex flex-col gap-4 lg:w-2/5">
        <section className="border border-black/30 dark:border-white/30 rounded-xl p-3">
          <h2 className="font-semibold mb-1">Tool axis</h2>
          <p className="text-sm opacity-80 mb-2">
            Split lines run straight across, at right angles to this axis. It is the axis you set while
            tracing the tool, or else found from the outline; nudge it for odd shapes. Find again goes back to it.
          </p>
          <div className="flex flex-row items-center gap-2 flex-wrap">
            <span id="axis-angle" className="font-mono w-16 text-right">
              {zones.angle.toFixed(1)}°
            </span>
            {[-1, -0.1, 0.1, 1].map((delta) => (
              <Button
                key={delta}
                id={`axis-nudge-${delta > 0 ? "plus" : "minus"}-${Math.abs(delta) == 1 ? "1" : "01"}`}
                className="h-8 w-14 py-0"
                size="medium"
                style="secondary"
                onClick={() => nudge(delta)}
              >
                {delta > 0 ? "+" : "−"}
                {Math.abs(delta)}°
              </Button>
            ))}
          </div>
          <div className="flex flex-row gap-2 mt-2 flex-wrap">
            <Button id="axis-turn-90" className="h-8 py-0" size="medium" style="secondary" onClick={() => nudge(90)}>
              Turn 90°
            </Button>
            <Button
              id="axis-flip"
              className="h-8 py-0"
              size="medium"
              style="secondary"
              onClick={() => setZones({ ...zones, flipped: !zones.flipped })}
            >
              Flip direction
            </Button>
            <Button id="axis-auto" className="h-8 py-0" size="medium" style="secondary" onClick={resetAxis}>
              Find again
            </Button>
          </div>
        </section>

        <section className="border border-black/30 dark:border-white/30 rounded-xl p-3">
          <h2 className="font-semibold mb-2 flex flex-row items-center gap-2">
            Zones <UnitToggle className="font-normal"></UnitToggle>
          </h2>
          <ol id="zone-list" className="flex flex-col gap-2">
            {zones.depths.map((depth, index) => (
              <li key={index} className="zone-row flex flex-row items-center gap-2">
                <span
                  className="inline-block w-3 h-3 rounded-sm shrink-0"
                  style={{ background: ZONE_COLORS[index % ZONE_COLORS.length] }}
                ></span>
                <span className="w-16 text-sm">Zone {index + 1}</span>
                <Button className="h-8 w-8 py-0" size="medium" style="secondary" onClick={() => setDepth(index, Math.round((depth - depthNudge) * 1000) / 1000)}>
                  −
                </Button>
                <CommitNumberInput
                  className="zone-depth-input w-20 h-8 rounded-md border border-black/40 dark:border-white/40 bg-transparent px-2 text-right"
                  step={length.step(0.1)}
                  min={0}
                  value={length.toUnit(depth)}
                  onCommit={(value) => setDepth(index, length.fromUnit(value))}
                ></CommitNumberInput>
                <span className="text-sm">{length.unit}</span>
                <Button className="h-8 w-8 py-0" size="medium" style="secondary" onClick={() => setDepth(index, Math.round((depth + depthNudge) * 1000) / 1000)}>
                  +
                </Button>
              </li>
            ))}
          </ol>
          {zones.splits.length > 0 && (
            <div className="mt-3">
              <h3 className="text-sm font-semibold mb-1">Split lines ({length.unit} from the {zones.flipped ? "far" : "near"} end)</h3>
              <ul className="flex flex-col gap-1">
                {zones.splits.map((split, index) => {
                  const fromEnd = zones.flipped ? range.max - split : split - range.min;
                  return (
                    <li key={index} className="split-row flex flex-row items-center gap-2 text-sm">
                      <span className="w-28 whitespace-nowrap">Between {index + 1} and {index + 2}</span>
                      <CommitNumberInput
                        className="split-input w-20 h-8 rounded-md border border-black/40 dark:border-white/40 bg-transparent px-2 text-right"
                        step={length.step(0.5)}
                        value={length.unit == "in" ? length.toUnit(fromEnd) : round1(fromEnd)}
                        onCommit={(typed) => {
                          const value = length.fromUnit(typed);
                          if (!Number.isFinite(value)) return;
                          setSplit(index, zones.flipped ? range.max - value : range.min + value);
                        }}
                      ></CommitNumberInput>
                      <span>
                        of {length.unit == "in" ? length.toUnit(range.length) : round1(range.length)} {length.unit}
                      </span>
                      <button
                        className="remove-split ml-auto underline opacity-80"
                        type="button"
                        onClick={() => removeSplit(index)}
                      >
                        Remove
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          <div className="flex flex-row gap-2 mt-3 flex-wrap">
            <Button id="add-split" className="h-8 py-0" size="medium" style="secondary" onClick={addSplit}>
              {zoneCount == 1 ? "Add a split" : "Add another split"}
            </Button>
            {zoneCount > 1 && (
              <Button id="one-depth" className="h-8 py-0" size="medium" style="secondary" onClick={oneDepth}>
                Use one depth
              </Button>
            )}
          </div>
        </section>

        <p id="organizer-height-hint" className="text-sm opacity-80">
          Deepest pocket {deepest} mm
          {units
            ? `: needs an organizer at least ${units} units (${units * 7} mm) tall with the default 1.2 mm floor.`
            : "."}
        </p>

        <div className="flex flex-row gap-2">
          <Button className="w-auto" size="big" style="secondary" onClick={leave}>
            Skip
          </Button>
          <Button id="save-tool-depths" className="grow" size="big" style={saving ? "disabled" : "primary"} onClick={save}>
            Save tool
          </Button>
        </div>
      </div>
    </div>
  );
};

type TopViewProps = {
  rings: Point[][];
  zones: ToolZones;
  onSplitChange: (index: number, position: number) => void;
};

// The outline from above, turned so the axis runs left to right, with the
// zones coloured and the split lines draggable.
const TopView = ({ rings, zones, onSplitChange }: TopViewProps) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [dragging, setDragging] = useState<number>();
  const sign = zones.flipped ? -1 : 1;
  // Flipping turns the view half round, so the outline is not mirrored.
  const view = rings.map((ring) => ring.map((p) => ({ x: sign * along(p, zones.angle), y: sign * across(p, zones.angle) })));
  const xs = view.flat().map((it) => it.x);
  const ys = view.flat().map((it) => it.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const pad = Math.max(maxX - minX, maxY - minY) * 0.06;
  const box = { x: minX - pad, y: minY - pad, w: maxX - minX + 2 * pad, h: maxY - minY + 2 * pad };
  const path = view
    .map((ring) => "M" + ring.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join("L") + "Z")
    .join(" ");
  const edges = [-Infinity, ...zones.splits, Infinity];
  const stroke = box.w / 300;

  const positionOf = (event: React.PointerEvent) => {
    const svg = svgRef.current;
    if (!svg) return undefined;
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const local = point.matrixTransform(svg.getScreenCTM()!.inverse());
    return sign * local.x;
  };

  return (
    <div className="border border-black/30 dark:border-white/30 rounded-xl p-2">
      <div className="text-sm opacity-80 mb-1">Top view: drag a split line to move it.</div>
      <svg
        id="tool-depths-top-view"
        ref={svgRef}
        viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
        className="w-full max-h-64 touch-none select-none"
        onPointerMove={(event) => {
          if (dragging == undefined) return;
          const position = positionOf(event);
          if (position != undefined) onSplitChange(dragging, position);
        }}
        onPointerUp={() => setDragging(undefined)}
        onPointerLeave={() => setDragging(undefined)}
      >
        <defs>
          <clipPath id="tool-outline-clip">
            <path d={path} fillRule="evenodd"></path>
          </clipPath>
        </defs>
        <g clipPath="url(#tool-outline-clip)">
          {zones.depths.map((_, index) => {
            const from = edges[index];
            const to = edges[index + 1];
            const lo = Math.min(sign * from, sign * to);
            const hi = Math.max(sign * from, sign * to);
            const left = Number.isFinite(lo) ? lo : box.x;
            const right = Number.isFinite(hi) ? hi : box.x + box.w;
            return (
              <rect
                key={index}
                x={left}
                y={box.y}
                width={Math.max(0, right - left)}
                height={box.h}
                fill={ZONE_COLORS[index % ZONE_COLORS.length]}
                opacity={0.45}
              ></rect>
            );
          })}
        </g>
        <path d={path} fill="none" stroke="currentColor" strokeWidth={stroke} fillRule="evenodd"></path>
        {zones.splits.map((split, index) => (
          <g key={index} className="cursor-ew-resize" onPointerDown={(event) => {
            (event.target as Element).setPointerCapture?.(event.pointerId);
            setDragging(index);
          }}>
            <line
              x1={sign * split}
              x2={sign * split}
              y1={box.y}
              y2={box.y + box.h}
              stroke="transparent"
              strokeWidth={stroke * 12}
            ></line>
            <line
              className="split-line"
              x1={sign * split}
              x2={sign * split}
              y1={box.y}
              y2={box.y + box.h}
              stroke="#DA4167"
              strokeWidth={stroke * 2}
              strokeDasharray={`${stroke * 6} ${stroke * 3}`}
            ></line>
            <circle cx={sign * split} cy={box.y + stroke * 8} r={stroke * 6} fill="#DA4167"></circle>
          </g>
        ))}
      </svg>
    </div>
  );
};

export default ToolDepths;
