import Item from "../Item";
import ItemType from "../ItemType";
import Gridfinity from "./gridfinity/Gridfinity";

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
    if (child.type == ItemType.Contour) {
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
  if (parent?.type == ItemType.Contour) {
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
  const world = parent?.type == ItemType.Contour ? ({ ...text, ...fromCutoutFrame(text, parent) } as Item) : text;
  if (target.type == ItemType.Contour) return { ...world, ...toCutoutFrame(world, target) } as Item;
  if (target.type == ItemType.Gridfinity) return world;
  return undefined;
};
