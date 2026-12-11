import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { callApi } from '@silverstripe/admin';

const AddBlockButton = ({ area, types, onAdded }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  const create = async (className) => {
    setIsOpen(false);
    setErrorMessage(null);
    try {
      const created = await callApi('POST', `/admin/api/elemental/elemental-areas/${area}/elements`, { ClassName: className });
      onAdded(created);
    } catch (error) {
      setErrorMessage(error.message);
    }
  };

  return (
    <>
      <button
        type="button"
        className="element-editor__add"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      >
        Add new block
      </button>
      {isOpen && (
        <div className="element-editor__types">
          {types.map(({ className, title }) => (
            <button key={className} type="button" onClick={() => create(className)}>{title}</button>
          ))}
        </div>
      )}
      {errorMessage && <div role="alert">{errorMessage}</div>}
    </>
  );
};

AddBlockButton.propTypes = {
  area: PropTypes.number.isRequired,
  types: PropTypes.arrayOf(PropTypes.shape({ className: PropTypes.string, title: PropTypes.string })).isRequired,
  onAdded: PropTypes.func.isRequired,
};

export default AddBlockButton;
