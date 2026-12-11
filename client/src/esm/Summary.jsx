import React from 'react';
import PropTypes from 'prop-types';

const Summary = ({ content }) => (
  <div className="element-editor-summary">
    <p className="element-editor-summary__content">{content || 'No preview available'}</p>
  </div>
);

Summary.propTypes = {
  content: PropTypes.string,
};

export default Summary;
