import { describe, expect, it } from "vitest";
import { movedOrganizerCell, organizerIssuesOf, stacksOf, withOrganizerMoved } from "./DrawerLayout";
import { gridfinityItemOf } from "../gridfinity/Gridfinity";
import { defaultGridfinityParams } from "../gridfinity/GridfinityParams";

const org = (name: string, cell: { x: number; y: number }, extra: any = {}) => {
  const it: any = gridfinityItemOf({ ...defaultGridfinityParams(), xSize: 2, ySize: 2, height: 3, keepFull: true, includeLip: true, ...extra }, [], cell);
  it.name = name;
  it.id = name;
  return it;
};
const drawerOf = (items: any[], depth = 100) => ({ id: "d", type: "drawer", params: { xCount: 6, yCount: 4, gridSize: 42, depth }, items }) as any;

describe("stacking organizers", () => {
  it("puts a later overlapping organizer on top, 7 mm per height unit up", () => {
    const stacks = stacksOf(drawerOf([org("A", { x: 0, y: 0 }), org("B", { x: 0, y: 0 })]));
    expect(stacks.get("A")!.base).toBe(0);
    expect(stacks.get("B")!.base).toBeCloseTo(21);
    expect(stacks.get("B")!.partlySupported).toBe(false);
  });
  it("bridges two lower organizers", () => {
    const stacks = stacksOf(drawerOf([org("A", { x: 0, y: 0 }), org("B", { x: 2, y: 0 }), org("C", { x: 1, y: 0 })]));
    expect(stacks.get("C")!.restsOn.map((it) => it.id).sort()).toEqual(["A", "B"]);
    expect(stacks.get("C")!.partlySupported).toBe(false);
  });
  it("warns when partly supported, without a lip, or too tall", () => {
    const drawer = drawerOf([org("A", { x: 0, y: 0 }, { includeLip: false }), org("B", { x: 1, y: 1 })], 40);
    const messages = organizerIssuesOf(drawer).map((it) => it.message).join(" | ");
    expect(messages).toMatch(/only partly supported/);
    expect(messages).toMatch(/no stacking lip/);
    expect(messages).toMatch(/more than the 40 mm drawer depth/);
  });
  it("moves a stacked organizer sideways and drops it once nothing is under it", () => {
    let drawer = drawerOf([org("A", { x: 0, y: 0 }), org("B", { x: 0, y: 0 })]);
    const b = () => drawer.items.find((it: any) => it.id == "B");
    for (let i = 0; i < 2; i++) {
      const cell = movedOrganizerCell(drawer, b(), 1, 0)!;
      drawer = { ...drawer, items: withOrganizerMoved(drawer, b(), cell) };
    }
    expect(stacksOf(drawer).get("B")!.base).toBe(0);
  });
  it("puts an organizer moved onto another on top", () => {
    const drawer = drawerOf([org("A", { x: 0, y: 0 }), org("B", { x: 4, y: 0 })]);
    const items = withOrganizerMoved(drawer, drawer.items[0], { x: 4, y: 0 });
    expect(items.map((it: any) => it.id)).toEqual(["B", "A"]);
    expect(stacksOf({ ...drawer, items }).get("A")!.base).toBeCloseTo(21);
  });
  it("drops the upper organizer when the lower one is deleted", () => {
    const drawer = drawerOf([org("B", { x: 0, y: 0 })]);
    expect(stacksOf(drawer).get("B")!.base).toBe(0);
  });
});
