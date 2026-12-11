import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { applyExtensions, useExtensions } from '@silverstripe/admin';

export const ACTIONS = [
  { name: 'publish', label: 'Publish' },
  { name: 'unpublish', label: 'Unpublish' },
  { name: 'duplicate', label: 'Duplicate' },
  { name: 'archive', label: 'Archive' },
];

const ElementActions = ({ block, onChoose }) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const extensions = useExtensions(block.meta.extensions || []);
  const coreItems = ACTIONS
    .filter(({ name }) => (block.meta.can || {})[name])
    .map(({ name, label }) => ({ name, label, onClick: () => onChoose(name) }));
  const items = applyExtensions(extensions || [], 'updateActionMenu', coreItems, block);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const close = (event) => {
      if (event.type === 'keydown' ? event.key === 'Escape' : !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [isOpen]);

  if (items.length === 0) {
    return null;
  }

  return (
    <div className="element-editor-actions" ref={containerRef}>
      <button
        type="button"
        className="element-editor-actions__toggle"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label="View actions"
        onClick={() => setIsOpen(!isOpen)}
      >
        &hellip;
      </button>
      {isOpen && (
        <div className="element-editor-actions__menu" role="menu">
          {items.map(({ name, label, onClick }) => (
            <button
              key={name}
              type="button"
              role="menuitem"
              className="element-editor-actions__item"
              onClick={() => {
                setIsOpen(false);
                onClick();
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

ElementActions.propTypes = {
  block: PropTypes.shape({
    meta: PropTypes.shape({
      can: PropTypes.objectOf(PropTypes.bool),
      extensions: PropTypes.arrayOf(PropTypes.string),
    }).isRequired,
  }).isRequired,
  onChoose: PropTypes.func.isRequired,
};

export default ElementActions;
