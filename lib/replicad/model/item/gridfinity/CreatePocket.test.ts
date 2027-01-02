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

  const distanceToRect = (p: { x: number; y: number }, r: any) => {
    const dx = Math.max(r.minX - p.x, 0, p.x - r.maxX);
    const dy = Math.max(r.minY - p.y, 0, p.y - r.maxY);
    return Math.hypot(dx, dy);
  };

  it("keeps the wall thickness from finger pockets (turned and moved with their tool pocket)", () => {
    const tool = {
      id: "t", type: ItemType.Contour, name: "Tool", height: 10,
      points: [{ points: [{ x: -5, y: -5 }, { x: 5, y: -5 }, { x: 5, y: 5 }, { x: -5, y: 5 }] }],
      cutout: { clearance: 0.5, chamfer: 1, fingerHoles: [{ x: 20, y: 0 }], holeDiameter: 20 },
      translation: { x: -30, y: -30, z: 23 }, rotation: { x: 0, y: 0, z: 90 },
    };
    const org = organizerWith([tool]);
    const plan = planPocket(org)!;
    // Turned 90°, the hole at (20, 0) sits at (-30, -10) in the organizer.
    const gap = distanceToRect({ x: -30, y: -10 }, plan.top) - 10;
    expect(gap).toBeGreaterThanOrEqual(org.params.wallThickness - 0.05);
    // Without the finger pocket the plan reaches further.
    const without = planPocket(organizerWith([{ ...tool, cutout: { ...tool.cutout, fingerHoles: [] } }]))!;
    const area = (r: any) => (r.maxX - r.minX) * (r.maxY - r.minY);
    expect(area(without.top)).toBeGreaterThan(area(plan.top));
  });

  it("keeps the wall thickness from other bonus pockets, chamfer included, also inside groups", () => {
    const box = {
      id: "b", type: ItemType.Primitive, name: "Bonus Pocket",
      params: { type: "box", width: 20, length: 20, height: 10, chamfer: 1 },
      translation: { x: 0, y: 0, z: 23 }, rotation: { x: 0, y: 0, z: 0 },
    };
    const cyl = {
      id: "c", type: ItemType.Primitive, name: "Bonus Pocket",
      params: { type: "cylinder", radius: 8, height: 10 },
      translation: { x: 5, y: 5, z: 0 }, rotation: { x: 0, y: 0, z: 0 },
    };
    const group = {
      id: "g", type: ItemType.Group, name: "Group", items: [cyl],
      translation: { x: 25, y: 25, z: 23 }, rotation: { x: 0, y: 0, z: 0 },
    };
    const org = organizerWith([box, group]);
    const plan = planPocket(org)!;
    const wall = org.params.wallThickness;
    // Box top edge (11 mm half-size with chamfer) grown by the wall.
    const r = plan.top;
    const overlapX = Math.min(r.maxX, 11 + wall) - Math.max(r.minX, -11 - wall);
    const overlapY = Math.min(r.maxY, 11 + wall) - Math.max(r.minY, -11 - wall);
    expect(overlapX <= 0.02 || overlapY <= 0.02).toBe(true);
    expect(distanceToRect({ x: 30, y: 30 }, r) - 8).toBeGreaterThanOrEqual(wall - 0.05);
  });
});
