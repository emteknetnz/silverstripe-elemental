import React from 'react';
import PropTypes from 'prop-types';
import {
  DndContext, closestCenter, PointerSensor, KeyboardSensor, useSensor, useSensors,
} from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';
import Element from './Element';
import { keyboardCoordinateGetter } from './keyboardCoordinates';

const ElementList = ({ elements, openId, onSaved, onReorder }) => {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: keyboardCoordinateGetter })
  );

  const handleDragEnd = ({ active, over }) => {
    if (!over) {
      return;
    }
    const ids = elements.map(({ ID }) => ID);
    onReorder(ids.indexOf(active.id), ids.indexOf(over.id));
  };

  return (
    <div className={`elemental-editor-list${elements.length ? '' : ' elemental-editor-list--empty'}`}>
      <DndContext
        sensors={sensors}
        autoScroll={false}
        collisionDetection={closestCenter}
        modifiers={[restrictToVerticalAxis]}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={elements.map(({ ID }) => ID)} strategy={verticalListSortingStrategy}>
          {elements.length === 0
            ? <div>Add blocks to place your content</div>
            : elements.map((element) => (
              <Element key={element.ID} element={element} isInitiallyOpen={element.ID === openId} onSaved={onSaved} />
            ))}
        </SortableContext>
      </DndContext>
    </div>
  );
};

ElementList.propTypes = {
  elements: PropTypes.arrayOf(PropTypes.object).isRequired,
  openId: PropTypes.number,
  onSaved: PropTypes.func.isRequired,
  onReorder: PropTypes.func.isRequired,
};

export default ElementList;
