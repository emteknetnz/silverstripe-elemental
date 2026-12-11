import React from 'react';
import PropTypes from 'prop-types';

const STATUS_TITLES = {
  draft: 'Item has not been published yet',
  modified: 'Item has unpublished changes',
};

const Header = ({ title, typeTitle, status, isOpen, onToggle, dragHandle, children }) => (
  <div className="element-editor-header">
    {dragHandle}
    <button
      type="button"
      className="element-editor-header__toggle"
      aria-expanded={isOpen}
      onClick={onToggle}
    >
      <span className="element-editor-header__type">{typeTitle}</span>
      <span className={`element-editor-header__title${title ? '' : ' element-editor-header__title--none'}`}>
        {title || `Untitled ${typeTitle} block`}
      </span>
    </button>
    {STATUS_TITLES[status] && (
      <span
        className={`element-editor-header__status element-editor-header__status--${status}`}
        title={STATUS_TITLES[status]}
      />
    )}
    {children}
  </div>
);

Header.propTypes = {
  title: PropTypes.string,
  typeTitle: PropTypes.string,
  status: PropTypes.string,
  isOpen: PropTypes.bool.isRequired,
  onToggle: PropTypes.func.isRequired,
  dragHandle: PropTypes.node,
  children: PropTypes.node,
};

export default Header;
