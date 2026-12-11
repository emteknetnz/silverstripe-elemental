/* global jest, test, expect, global */

import React from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as admin from '@silverstripe/admin';
import { callApi, ApiError, useQueryClient } from '@silverstripe/admin';
import { callApi as adminCallApi, ApiError as AdminApiError } from 'containers/AdminShell/api';
import FormEditScreen from 'containers/AdminShell/FormEditScreen';
import Slot from 'containers/AdminShell/Slot';
import { useExtensions, applyExtensions } from 'containers/AdminShell/extensions';
import ElementEditor from '../ElementEditor';

test('the ElementEditor renders with admin\'s React without console errors', async () => {
  global.fetch = jest.fn(() => Promise.resolve({
    ok: true,
    status: 200,
    json: () => Promise.resolve({ items: [], total: 0, limit: 20, offset: 0 }),
  }));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
  try {
    render(
      <QueryClientProvider client={client}>
        <ElementEditor layout={{ area: 1 }} />
      </QueryClientProvider>
    );
    await waitFor(() => expect(client.isFetching()).toBe(0));
    await act(async () => {});
    expect(spy).not.toHaveBeenCalled();
  } finally {
    spy.mockRestore();
  }
});

test('react and react-dom resolve to admin\'s copy and a facade hook works under the test provider', () => {
  const Probe = () => {
    const client = useQueryClient();
    return <p>{client ? 'Has client' : 'No client'}</p>;
  };
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Probe />
    </QueryClientProvider>
  );
  expect(screen.getByText('Has client')).toBeTruthy();
  const reactPath = require.resolve('react');
  const reactDomPath = require.resolve('react-dom');
  expect(reactPath).toContain('/silverstripe/admin/node_modules/react/');
  expect(reactDomPath).toContain('/silverstripe/admin/node_modules/react-dom/');
  expect(reactPath).not.toContain('/silverstripe-elemental/node_modules/');
  expect(reactDomPath).not.toContain('/silverstripe-elemental/node_modules/');
});

test('the test facade callApi and ApiError are admin\'s own', () => {
  expect(typeof ApiError).toBe('function');
  expect(callApi).toBe(adminCallApi);
  expect(ApiError).toBe(AdminApiError);
  expect(new ApiError(422, [{ value: 'Bad' }]) instanceof AdminApiError).toBe(true);
});

test('the test facade exports what a module editor needs as admin\'s own objects', () => {
  expect(admin.FormEditScreen).toBe(FormEditScreen);
  expect(admin.Slot).toBe(Slot);
  expect(admin.useExtensions).toBe(useExtensions);
  expect(admin.applyExtensions).toBe(applyExtensions);
  [
    'callApi',
    'ApiError',
    'useQuery',
    'useQueryClient',
    'useFormState',
    'useField',
    'useFieldValue',
    'SchemaForm',
    'RhfAdapter',
    'ErrorList',
    'RelationRows',
    'RelationGrid',
    'UnsupportedField',
    'fieldHolder',
    'normaliseFields',
    'buildDefaultValues',
    'lazyComponent',
    'FormEditScreen',
    'Slot',
    'useExtensions',
    'applyExtensions',
  ].forEach((name) => expect(admin[name]).toBeDefined());
});
