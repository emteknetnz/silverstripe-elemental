import { KeyboardCode } from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';

// Ported from CMS 6 ElementList: dnd-kit's sortableKeyboardCoordinates jumps several blocks when they differ in height
export const keyboardCoordinateGetter = (event, { context: { active, over, droppableContainers } }) => {
  event.preventDefault();
  if (!droppableContainers || !active || !active.data.current || !active.data.current.sortable) {
    return undefined;
  }
  const { items } = active.data.current.sortable;
  const activeIndex = items.indexOf(active.id);
  const overIndex = items.indexOf(over ? over.id : active.id);
  if (overIndex === -1 || activeIndex === -1) {
    return undefined;
  }
  let nextIndex = overIndex;
  let direction = 1;
  if (event.code === KeyboardCode.Down || event.code === KeyboardCode.Right) {
    nextIndex = Math.min(overIndex + 1, items.length - 1);
  } else if (event.code === KeyboardCode.Up || event.code === KeyboardCode.Left) {
    nextIndex = Math.max(0, overIndex - 1);
    direction = -1;
  } else {
    return undefined;
  }
  if (nextIndex === overIndex) {
    return undefined;
  }
  const nextId = arrayMove(items, activeIndex, overIndex)[nextIndex];
  const activeContainer = droppableContainers.get(active.id);
  const nextContainer = droppableContainers.get(nextId);
  const activeNode = activeContainer && activeContainer.node.current;
  const nextNode = nextContainer && nextContainer.node.current;
  if (!activeNode || !nextNode) {
    return undefined;
  }
  const activeRect = activeNode.getBoundingClientRect();
  const nextRect = nextNode.getBoundingClientRect();
  const gap = direction === 1 ? nextRect.top - activeRect.bottom : activeRect.top - nextRect.bottom;
  return { x: 0, y: activeRect.top + direction * (nextRect.height + gap) };
};
