import { arrayMove } from '@dnd-kit/sortable';

// Returns { ID, Sort } for each block whose position changed, Sort being the 1-based position after the move
export const buildReorderItems = (items, fromIndex, toIndex) => {
  const moved = arrayMove(items, fromIndex, toIndex);
  const changes = [];
  moved.forEach((item, index) => {
    if (item.ID !== items[index].ID) {
      changes.push({ ID: item.ID, Sort: index + 1 });
    }
  });
  return changes;
};
