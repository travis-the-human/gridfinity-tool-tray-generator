import { describe, expect, it } from "vitest";
import { planPocket, rectHitsPolygon } from "./CreatePocket";
import { gridfinityItemOf } from "./Gridfinity";
import { defaultGridfinityParams } from "./GridfinityParams";
import { insideBoundsOf, pocketOutlineOf } from "../contour/CutoutPlacement";
import { offsetPolygon } from "@/lib/replicad/draw/PolygonOffset";
import ItemType from "../../ItemType";

const organizerWith = (items: any[]) => {
  const org: any = gridfinityItemOf({ ...defaultGridfinityParams(), xSize: 2, ySize: 2, height: 4, keepFull: true }, [], { x: 0, y: 0 });
  org.items = items;
  return org;
};

describe("create pocket", () => {
  it("fills an empty organizer up to its edge limit", () => {
    const org = organizerWith([]);
    const plan = planPocket(org)!;
    const inside = insideBoundsOf(org.params);
    expect(plan.top.minX).toBeCloseTo(inside.minX, 1);
    expect(plan.top.maxY).toBeCloseTo(inside.maxY, 1);
    expect(plan.depth).toBeCloseTo(23 - org.params.wallThickness);
  });

  it("keeps the wall thickness from a cutout and picks the larger free side", () => {
    const tool = {
      id: "t", type: ItemType.Contour, name: "Tool", height: 10,
      points: [{ points: [{ x: -5, y: -30 }, { x: 5, y: -30 }, { x: 5, y: 30 }, { x: -5, y: 30 }] }],
      cutout: { clearance: 0.5, chamfer: 1 }, translation: { x: -25, y: 0, z: 23 }, rotation: { x: 0, y: 0, z: 0 },
    };
    const org = organizerWith([tool]);
    const plan = planPocket(org)!;
    expect(plan.top.minX).toBeGreaterThan(-25 + 6.5);
    const grown = offsetPolygon(pocketOutlineOf(tool as any), org.params.wallThickness - 0.01);
    const xs = grown.map((p) => p.x), ys = grown.map((p) => p.y);
    const bounds = { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
    expect(rectHitsPolygon(plan.top, { polygon: grown, bounds })).toBe(false);
    expect(plan.top.minX - (-25 + 6.5)).toBeLessThan(org.params.wallThickness + 0.1);
  });

  it("gives up when there is no room", () => {
    const big = {
      id: "t", type: ItemType.Contour, name: "Tool", height: 10,
      points: [{ points: [{ x: -40, y: -40 }, { x: 40, y: -40 }, { x: 40, y: 40 }, { x: -40, y: 40 }] }],
      cutout: { clearance: 0.5, chamfer: 1 }, translation: { x: 0, y: 0, z: 23 }, rotation: { x: 0, y: 0, z: 0 },
    };
    expect(planPocket(organizerWith([big]))).toBeUndefined();
  });
});
