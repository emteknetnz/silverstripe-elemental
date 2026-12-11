import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { callApi, FormEditScreen } from '@silverstripe/admin';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import Header from './Header';
import Summary from './Summary';
import ElementActions from './ElementActions';

const Element = ({ element, isInitiallyOpen, onSaved }) => {
  const [isOpen, setIsOpen] = useState(isInitiallyOpen);
  const [isConfirmingArchive, setIsConfirmingArchive] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const {
    attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging,
  } = useSortable({ id: element.ID });

  const runAction = async (name) => {
    setErrorMessage(null);
    setIsConfirmingArchive(false);
    try {
      await callApi('POST', `/admin/api/elemental/elements/${element.ID}:${name}`, {});
      onSaved();
    } catch (error) {
      setErrorMessage(error.message);
    }
  };

  const { status } = element.meta;
  const archivePrompt = status === 'published' || status === 'modified'
    ? 'Warning: This block will be unpublished before being sent to the archive. Are you sure you want to proceed?'
    : 'Are you sure you want to send this block to the archive?';

  const dragHandle = (
    <button
      type="button"
      ref={setActivatorNodeRef}
      className="element-editor-header__handle"
      {...attributes}
      {...listeners}
      aria-label="Reorder block"
    >
      &#8942;
    </button>
  );

  return (
    <div
      className={`element-editor__element${isDragging ? ' element-editor__element--dragging' : ''}`}
      data-element-id={element.ID}
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <Header
        title={element.Title}
        typeTitle={element.meta.typeTitle}
        status={status}
        isOpen={isOpen}
        onToggle={() => setIsOpen(!isOpen)}
        dragHandle={dragHandle}
      >
        <ElementActions
          block={element}
          onChoose={(name) => (name === 'archive' ? setIsConfirmingArchive(true) : runAction(name))}
        />
      </Header>
      {isConfirmingArchive && (
        <div className="element-editor__confirm">
          <p>{archivePrompt}</p>
          <button type="button" onClick={() => runAction('archive')}>Archive</button>
          <button type="button" onClick={() => setIsConfirmingArchive(false)}>Cancel</button>
        </div>
      )}
      {errorMessage && <div role="alert">{errorMessage}</div>}
      {isOpen
        ? <FormEditScreen recordUrl={`/admin/api/elemental/elements/${element.ID}`} onSaved={onSaved} />
        : <Summary content={element.meta.summary} />}
    </div>
  );
};

Element.propTypes = {
  element: PropTypes.shape({
    ID: PropTypes.number.isRequired,
    Title: PropTypes.string,
    meta: PropTypes.shape({
      typeTitle: PropTypes.string,
      summary: PropTypes.string,
      status: PropTypes.string,
      can: PropTypes.objectOf(PropTypes.bool),
    }).isRequired,
  }).isRequired,
  isInitiallyOpen: PropTypes.bool,
  onSaved: PropTypes.func.isRequired,
};

export default Element;
