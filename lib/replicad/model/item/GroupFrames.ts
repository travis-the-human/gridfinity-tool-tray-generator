import Item from "../Item";
import ItemType from "../ItemType";
import Gridfinity from "./gridfinity/Gridfinity";

// Groups in an organizer only turn about Z (like everything in it), so a
// group's contents are placed in a flat frame: a shift plus a Z-turn. These
// helpers move placements between a container's frame and the organizer's.

export type Frame = {
  translation: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
};

type Transform = { translation?: { x: number; y: number; z: number }; rotation?: { x: number; y: number; z: number } };
const zero = { x: 0, y: 0, z: 0 };

const intoParent = (local: Transform, parent: Transform) => {
  const t = local.translation ?? zero;
  const c = parent.translation ?? zero;
  const angle = ((parent.rotation?.z ?? 0) * Math.PI) / 180;
  return {
    translation: {
      x: c.x + t.x * Math.cos(angle) - t.y * Math.sin(angle),
      y: c.y + t.x * Math.sin(angle) + t.y * Math.cos(angle),
      z: c.z + t.z,
    },
    rotation: { ...(local.rotation ?? zero), z: (local.rotation?.z ?? 0) + (parent.rotation?.z ?? 0) },
  };
};

const outOfParent = (world: Transform, parent: Transform) => {
  const t = world.translation ?? zero;
  const c = parent.translation ?? zero;
  const angle = (-(parent.rotation?.z ?? 0) * Math.PI) / 180;
  const dx = t.x - c.x;
  const dy = t.y - c.y;
  return {
    translation: {
      x: dx * Math.cos(angle) - dy * Math.sin(angle),
      y: dx * Math.sin(angle) + dy * Math.cos(angle),
      z: t.z - c.z,
    },
    rotation: { ...(world.rotation ?? zero), z: (world.rotation?.z ?? 0) - (parent.rotation?.z ?? 0) },
  };
};

export const IDENTITY_FRAME: Frame = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0 },
};

// The frame of `inner` (placed in `outer`) in the organizer's frame.
export const composeFrames = (outer: Frame, inner: Partial<Frame>): Frame => {
  const placed = intoParent(inner, outer);
  return { translation: placed.translation, rotation: { x: 0, y: 0, z: placed.rotation.z } };
};

export const isIdentityFrame = (frame: Frame) =>
  frame.translation.x == 0 && frame.translation.y == 0 && frame.translation.z == 0 && frame.rotation.z == 0;

// An item placed in a container with this frame, as placed in the organizer.
export const toOrganizerFrame = <T extends Item>(item: T, frame: Frame): T =>
  isIdentityFrame(frame) ? item : ({ ...item, ...intoParent(item, frame) } as T);

// An item placed in the organizer, as placed in a container with this frame.
export const toContainerFrame = <T extends Item>(item: T, frame: Frame): T =>
  isIdentityFrame(frame) ? item : ({ ...item, ...outOfParent(item, frame) } as T);

export type PlacedChild = { item: Item; world: Item; frame: Frame; group?: Item };

// Everything directly in an organizer or inside its groups (at any depth),
// each with its placement in the organizer's frame. Groups themselves are left out.
export const placedChildrenOf = (organizer: Item & Gridfinity): PlacedChild[] => {
  const result: PlacedChild[] = [];
  const visit = (items: Item[], frame: Frame, group?: Item) => {
    for (const child of items) {
      if (child.type == ItemType.Group) {
        visit((child as any).items ?? [], composeFrames(frame, child), child);
      } else {
        result.push({ item: child, world: toOrganizerFrame(child, frame), frame, group });
      }
    }
  };
  visit(organizer.items ?? [], IDENTITY_FRAME);
  return result;
};

export const worldChildrenOf = (organizer: Item & Gridfinity): Item[] =>
  placedChildrenOf(organizer).map((it) => it.world);

// The organizer an item sits in, through any groups, and the frame of the
// container that holds it (the organizer's own frame when not in a group).
export const organizerFrameOf = (
  itemId: string,
  findParentId: (id: string) => string | undefined,
  findById: (id: string) => Item | undefined
): { organizer: Item & Gridfinity; frame: Frame } | undefined => {
  const groups: Item[] = [];
  let parentId = findParentId(itemId);
  let parent = parentId ? findById(parentId) : undefined;
  while (parent?.type == ItemType.Group) {
    groups.unshift(parent);
    parentId = findParentId(parent.id);
    parent = parentId ? findById(parentId) : undefined;
  }
  if (parent?.type != ItemType.Gridfinity) return undefined;
  const frame = groups.reduce<Frame>((current, group) => composeFrames(current, group), IDENTITY_FRAME);
  return { organizer: parent as Item & Gridfinity, frame };
};
