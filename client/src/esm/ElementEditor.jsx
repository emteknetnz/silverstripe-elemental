import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { callApi, useQuery, useQueryClient } from '@silverstripe/admin';
import './ElementEditor.css';
import ElementList from './ElementList';
import Toolbar from './Toolbar';
import { buildReorderItems } from './reorder';

const ElementEditor = ({ layout, field }) => {
  const listAddress = `/admin/api/elemental/elemental-areas/${layout.area}/elements`;
  const queryClient = useQueryClient();
  const elements = useQuery({
    queryKey: ['elements', listAddress],
    queryFn: () => callApi('GET', listAddress),
  });
  const types = useQuery({
    queryKey: ['elements', listAddress, 'types'],
    queryFn: () => callApi('GET', `${listAddress}/types`),
  });

  const toolbarUrls = (field && field.data && field.data.slots && field.data.slots.toolbar) || [];
  const [openId, setOpenId] = useState(null);
  const [reorderError, setReorderError] = useState(null);
  const refetch = () => queryClient.invalidateQueries({ queryKey: ['elements', listAddress] });

  const reorder = async (fromIndex, toIndex) => {
    const { items } = elements.data;
    const changes = buildReorderItems(items, fromIndex, toIndex);
    if (changes.length === 0) {
      return;
    }
    setReorderError(null);
    try {
      await callApi('PATCH', listAddress, { items: changes });
    } catch (error) {
      setReorderError(error.message);
    }
    refetch();
  };

  let list = null;
  if (elements.isError) {
    list = <div role="alert">{elements.error.message}</div>;
  } else if (elements.data) {
    list = (
      <ElementList
        elements={elements.data.items}
        openId={openId}
        onSaved={refetch}
        onReorder={reorder}
      />
    );
  }

  return (
    <div className="element-editor">
      <Toolbar
        urls={toolbarUrls}
        area={layout.area}
        types={types.data ? types.data.items : []}
        onAdded={(block) => {
          setOpenId(block.ID);
          refetch();
        }}
      />
      {reorderError && <div role="alert">{reorderError}</div>}
      {list}
    </div>
  );
};

ElementEditor.propTypes = {
  layout: PropTypes.shape({ area: PropTypes.number.isRequired }).isRequired,
  field: PropTypes.shape({ data: PropTypes.shape({ slots: PropTypes.shape({ toolbar: PropTypes.arrayOf(PropTypes.string) }) }) }),
};

export default ElementEditor;
