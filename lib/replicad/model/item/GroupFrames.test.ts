import { describe, expect, it } from "vitest";
import { composeFrames, IDENTITY_FRAME, organizerFrameOf, placedChildrenOf, toContainerFrame, toOrganizerFrame } from "./GroupFrames";
import { gridfinityItemOf } from "./gridfinity/Gridfinity";
import { defaultGridfinityParams } from "./gridfinity/GridfinityParams";
import { planPocket } from "./gridfinity/CreatePocket";
import { normalizeModelData } from "../Normalize";
import { keptInPlace } from "../modification/move/KeepPlace";
import ItemType from "../ItemType";

const box = (id: string, x: number, y: number, size = 20) => ({
  id, type: ItemType.Primitive, name: id, params: { type: "box", width: size, length: size, height: 10 },
  translation: { x, y, z: 13 }, rotation: { x: 0, y: 0, z: 0 },
});
const group = (items: any[], x: number, y: number, turn = 0, z = 0) => ({
  id: "g", type: ItemType.Group, name: "Group", items,
  translation: { x, y, z }, rotation: { x: 0, y: 0, z: turn },
});
const organizerWith = (items: any[]) => {
  const org: any = gridfinityItemOf({ ...defaultGridfinityParams(), xSize: 2, ySize: 2, height: 4, keepFull: true }, [], { x: 0, y: 0 });
  org.items = items;
  return org;
};
const dataOf = (org: any) => ({ items: [{ id: "d", type: ItemType.Drawer, name: "Drawer", params: {}, items: [org] }] }) as any;

describe("group frames", () => {
  it("places a group's contents in the organizer and back", () => {
    const frame = composeFrames(IDENTITY_FRAME, group([], 10, 5, 90) as any);
    const world = toOrganizerFrame(box("a", 3, 0) as any, frame);
    expect(world.translation!.x).toBeCloseTo(10);
    expect(world.translation!.y).toBeCloseTo(8);
    expect(world.rotation!.z).toBeCloseTo(90);
    const back = toContainerFrame(world, frame);
    expect(back.translation!.x).toBeCloseTo(3);
    expect(back.translation!.y).toBeCloseTo(0);
    expect(back.rotation!.z).toBeCloseTo(0);
  });

  it("lists grouped items with their organizer placement and finds their organizer", () => {
    const org = organizerWith([box("a", -20, 0), group([box("b", 0, 0)], 20, 10)]);
    const placed = placedChildrenOf(org);
    expect(placed.map((it) => it.item.id)).toEqual(["a", "b"]);
    expect(placed[1].world.translation).toMatchObject({ x: 20, y: 10 });
    const data = dataOf(org);
    const parents: Record<string, string> = { a: org.id, g: org.id, b: "g", [org.id]: "d" };
    const all: Record<string, any> = { [org.id]: org, g: org.items[1], a: org.items[0], b: org.items[1].items[0], d: data.items[0] };
    const found = organizerFrameOf("b", (id) => parents[id], (id) => all[id]);
    expect(found?.organizer.id).toBe(org.id);
    expect(found?.frame.translation).toMatchObject({ x: 20, y: 10 });
  });

  it("lays a tilted group flat and keeps a grouped box pocket's top on the organizer's top", () => {
    const org = organizerWith([{ ...group([box("b", 0, 0)], 0, 0, 0, 2), rotation: { x: 15, y: 0, z: 30 } }]);
    const result = (normalizeModelData(dataOf(org)) as any).items[0].items[0].items[0];
    expect(result.rotation).toEqual({ x: 0, y: 0, z: 30 });
    expect((result as any).items[0].translation.z + result.translation.z).toBeCloseTo(23 - 10);
  });

  it("treats grouped pockets as obstacles for a free-space pocket, and skips the refitted one", () => {
    const org = organizerWith([group([box("b", 0, 0, 60)], 0, 0)]);
    const blocked = planPocket(org);
    const skipped = planPocket(org, { skip: "b" })!;
    expect(blocked == undefined || blocked.width * blocked.length < skipped.width * skipped.length).toBe(true);
    expect(skipped.width).toBeGreaterThan(60);
  });

  it("keeps an item's place when it is moved into a moved, turned group", () => {
    const org = organizerWith([box("a", 15, 5), group([], 10, 5, 90)]);
    const data = dataOf(org);
    const moved = keptInPlace(data, org.items[0], "g");
    const world = toOrganizerFrame(moved as any, composeFrames(IDENTITY_FRAME, org.items[1]));
    expect(world.translation!.x).toBeCloseTo(15);
    expect(world.translation!.y).toBeCloseTo(5);
  });
});
