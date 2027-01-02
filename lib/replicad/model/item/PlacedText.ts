import Item from "../Item";
import ItemType from "../ItemType";
import Gridfinity from "./gridfinity/Gridfinity";
import { pocketItemUnder, textCentreOf } from "./TextSurface";
import { rangeAlong, toolAxisOf, widthProfile } from "@/lib/data/contour/ToolZones";
import { holdsText } from "../Children";

type Transform = { translation?: { x: number; y: number; z: number }; rotation?: { x: number; y: number; z: number } };

const zero = { x: 0, y: 0, z: 0 };

// A point and Z-turn from a tool cutout's frame into the organizer's frame.
export const fromCutoutFrame = (local: Transform, cutout: Transform) => {
  const t = local.translation ?? zero;
  const c = cutout.translation ?? zero;
  const angle = ((cutout.rotation?.z ?? 0) * Math.PI) / 180;
  return {
    translation: {
      x: c.x + t.x * Math.cos(angle) - t.y * Math.sin(angle),
      y: c.y + t.x * Math.sin(angle) + t.y * Math.cos(angle),
      z: c.z + t.z,
    },
    rotation: { ...(local.rotation ?? zero), z: (local.rotation?.z ?? 0) + (cutout.rotation?.z ?? 0) },
  };
};

// The inverse: from the organizer's frame into a tool cutout's frame.
export const toCutoutFrame = (world: Transform, cutout: Transform) => {
  const t = world.translation ?? zero;
  const c = cutout.translation ?? zero;
  const angle = (-(cutout.rotation?.z ?? 0) * Math.PI) / 180;
  const dx = t.x - c.x;
  const dy = t.y - c.y;
  return {
    translation: {
      x: dx * Math.cos(angle) - dy * Math.sin(angle),
      y: dx * Math.sin(angle) + dy * Math.cos(angle),
      z: t.z - c.z,
    },
    rotation: { ...(world.rotation ?? zero), z: (world.rotation?.z ?? 0) - (cutout.rotation?.z ?? 0) },
  };
};

export type PlacedText = { text: Item; world: Item; cutout?: Item };

// Every text of an organizer, on it or inside one of its tool cutouts, with
// its placement in the organizer's frame.
export const placedTextsOf = (organizer: Item & Gridfinity): PlacedText[] =>
  (organizer.items ?? []).flatMap((child): PlacedText[] => {
    if (child.type == ItemType.Text) return [{ text: child, world: child }];
    if (child.type == ItemType.Contour || child.type == ItemType.Primitive) {
      return ((child as any).items ?? [])
        .filter((it: Item) => it.type == ItemType.Text)
        .map((text: Item) => ({ text, world: { ...text, ...fromCutoutFrame(text, child) } as Item, cutout: child }));
    }
    return [];
  });

// The text's organizer and its placement there, from wherever it sits.
export const placedTextFor = (
  textId: string,
  findParentId: (id: string) => string | undefined,
  findById: (id: string) => Item | undefined
): { organizer?: Item & Gridfinity; placed?: PlacedText } => {
  const parentId = findParentId(textId);
  let parent = parentId ? findById(parentId) : undefined;
  if (parent?.type == ItemType.Contour || parent?.type == ItemType.Primitive) {
    const ownerId = findParentId(parent.id);
    parent = ownerId ? findById(ownerId) : undefined;
  }
  if (parent?.type != ItemType.Gridfinity) return {};
  const organizer = parent as Item & Gridfinity;
  return { organizer, placed: placedTextsOf(organizer).find((it) => it.text.id == textId) };
};

// A text item moved into a tool cutout or out to the organizer, keeping its
// place in the organizer (its Z is settled by the normalizer afterwards).
export const textMovedTo = (text: Item, parent: Item | undefined, target: Item): Item | undefined => {
  if (text.type != ItemType.Text) return undefined;
  const inPocket = (it?: Item) => it?.type == ItemType.Contour || it?.type == ItemType.Primitive;
  const world = inPocket(parent) ? ({ ...text, ...fromCutoutFrame(text, parent!) } as Item) : text;
  if (inPocket(target)) return { ...world, ...toCutoutFrame(world, target) } as Item;
  if (target.type == ItemType.Gridfinity) return world;
  return undefined;
};

// Text belongs to the pocket its centre is over (tool pocket or bonus
// pocket), or to the organizer: moves each text there, keeping its place.
export const settledTexts = (organizer: Item & Gridfinity): Item & Gridfinity => {
  const placed = placedTextsOf(organizer);
  const moves: { text: Item; from?: Item; to?: Item }[] = [];
  // Text moves only between the organizer and the pockets directly in it;
  // a group keeps its own contents.
  const direct = new Set((organizer.items ?? []).map((it) => it.id));
  placed.forEach(({ text, world, cutout }) => {
    const under = pocketItemUnder(organizer, textCentreOf(world as any))?.item;
    const target = under && holdsText(under) && direct.has(under.id) ? under : undefined;
    if ((target?.id ?? undefined) != (cutout?.id ?? undefined)) moves.push({ text, from: cutout, to: target });
  });
  if (moves.length == 0) return organizer;
  const moving = new Set(moves.map((it) => it.text.id));
  const arriving = new Map<string, Item[]>();
  const loose: Item[] = [];
  moves.forEach(({ text, from, to }) => {
    const moved = textMovedTo(text, from, to ?? organizer)!;
    if (to) arriving.set(to.id, [...(arriving.get(to.id) ?? []), moved]);
    else loose.push(moved);
  });
  const items = (organizer.items ?? [])
    .filter((it) => !moving.has(it.id))
    .map((child) => {
      const inside = ((child as any).items ?? []) as Item[];
      const kept = inside.filter((it) => !moving.has(it.id));
      const added = arriving.get(child.id) ?? [];
      if (kept.length == inside.length && added.length == 0) return child;
      return { ...child, items: [...kept, ...added] } as Item;
    });
  return { ...organizer, items: [...items, ...loose] };
};

// New text on a pocket's floor, in the pocket's own frame: centred, turned
// along the pocket's longest axis (reading left to right / bottom to top),
// and small enough to fit the floor.
export const textOnPocketFloor = (pocket: Item, text: Item): Item => {
  let angle = 0;
  let centre = { x: 0, y: 0 };
  let length = 0;
  let width = 0;
  if (pocket.type == ItemType.Contour) {
    const points = ((pocket as any).points ?? []) as { points: { x: number; y: number }[] }[];
    const rings = points.map((it) => it.points).filter((it) => it.length >= 3);
    const zones = (pocket as any).zones;
    angle = zones?.axis
      ? (Math.atan2(zones.axis.to.y - zones.axis.from.y, zones.axis.to.x - zones.axis.from.x) * 180) / Math.PI
      : toolAxisOf(rings);
    const range = rangeAlong(rings, angle);
    const slices = widthProfile(rings, angle, 60);
    const middle = slices.length > 0 ? slices.reduce((best, it) => (it.width > best.width ? it : best)) : undefined;
    length = range.length;
    width = middle?.width ?? 0;
    // The widest cross-section's middle, so the text sits on the roomiest part.
    const s = middle?.s ?? (range.min + range.max) / 2;
    const t = middle?.center ?? 0;
    const rad = (angle * Math.PI) / 180;
    centre = { x: s * Math.cos(rad) - t * Math.sin(rad), y: s * Math.sin(rad) + t * Math.cos(rad) };
  } else if (pocket.type == ItemType.Primitive) {
    const params = (pocket as any).params;
    if (params.type == "box") {
      angle = params.width >= params.length ? 0 : 90;
      length = Math.max(params.width, params.length);
      width = Math.min(params.width, params.length);
    } else {
      length = width = 2 * (params.radius ?? 0);
    }
  }
  // Keep it readable: never upside down.
  angle = ((angle % 180) + 180) % 180;
  if (angle > 90) angle -= 180;
  const chars = Math.max(1, ((text as any).text || " ").length);
  const fits = Math.min(10, (0.6 * width) / 0.72, (0.8 * length) / (0.6 * chars));
  const fontSize = Math.max(3, Math.floor(fits * 2) / 2);
  const placed = { ...text, fontSize, rotation: { x: 0, y: 0, z: Math.round(angle * 10) / 10 } } as any;
  const offset = textCentreOf({ ...placed, translation: { x: 0, y: 0, z: 0 } });
  return { ...placed, translation: { x: centre.x - offset.x, y: centre.y - offset.y, z: 0 } } as Item;
};
