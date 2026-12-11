import React from 'react';
import PropTypes from 'prop-types';
import { Slot } from '@silverstripe/admin';

const Toolbar = ({ urls, area, types, onAdded }) => (
  <div className="element-editor__toolbar">
    <Slot urls={urls} slotProps={{ area, types, onAdded }} />
  </div>
);

Toolbar.propTypes = {
  urls: PropTypes.arrayOf(PropTypes.string).isRequired,
  area: PropTypes.number.isRequired,
  types: PropTypes.arrayOf(PropTypes.shape({ className: PropTypes.string, title: PropTypes.string })).isRequired,
  onAdded: PropTypes.func.isRequired,
};

export default Toolbar;
