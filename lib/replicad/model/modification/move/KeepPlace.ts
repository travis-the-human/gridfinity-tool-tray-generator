import { forModelData } from "../../ForModelData";
import Item from "../../Item";
import ItemType from "../../ItemType";
import ModelData from "../../ModelData";
import { composeFrames, IDENTITY_FRAME, organizerFrameOf, toContainerFrame, toOrganizerFrame } from "../../item/GroupFrames";

// An item moved into another container (its organizer or a group in it),
// placed so it stays where it was in the organizer.
export const keptInPlace = (data: ModelData, item: Item, containerId: string | undefined): Item => {
  if (!containerId) return item;
  const query = forModelData(data);
  const find = (id: string) => query.findById(id);
  const from = organizerFrameOf(item.id, query.findParentId, find);
  const container = query.findById(containerId);
  if (!from || !container) return item;
  let to: { organizerId: string; frame: typeof IDENTITY_FRAME } | undefined;
  if (container.type == ItemType.Gridfinity) {
    to = { organizerId: container.id, frame: IDENTITY_FRAME };
  } else if (container.type == ItemType.Group) {
    const outer = organizerFrameOf(container.id, query.findParentId, find);
    if (outer) to = { organizerId: outer.organizer.id, frame: composeFrames(outer.frame, container) };
  }
  if (!to || to.organizerId != from.organizer.id) return item;
  return toContainerFrame(toOrganizerFrame(item, from.frame), to.frame);
};
