import Item from "../../Item";
import {
  childItemsOf,
  modificationsOf,
  withChildItems,
  withModifications,
  isFingerHolesRowId,
  contourIdOfFingerHolesRow,
} from "../../Children";

const deleteById = (id: string, items: Item[]): Item[] => {
  // Deleting the finger-pockets row removes the tool pocket's holes.
  if (isFingerHolesRowId(id)) {
    const contourId = contourIdOfFingerHolesRow(id);
    const clear = (list: Item[]): Item[] =>
      list.map((it) => {
        let result = it;
        if (it.id == contourId && (it as any).cutout) {
          result = { ...it, cutout: { ...(it as any).cutout, fingerHoles: [] } } as Item;
        }
        const children = childItemsOf(result);
        return children ? withChildItems(result, clear(children)) : result;
      });
    return clear(items);
  }
  return items
    .filter((it) => it.id != id)
    .map((it) => {
      let result = it;
      const children = childItemsOf(result);
      if (children) result = withChildItems(result, deleteById(id, children));
      const modifications = modificationsOf(result);
      if (modifications) {
        result = withModifications(result, deleteById(id, modifications));
      }
      return result;
    });
};

export default deleteById;
