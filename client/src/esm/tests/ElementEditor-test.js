/* global jest, test, expect, window, global, beforeEach */

import React from 'react';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import ElementEditor from '../ElementEditor';

const emptyMessage = 'Add blocks to place your content';

const threeBlocks = {
  items: [
    { ID: 7, Title: 'First block', meta: { typeTitle: 'My Block', summary: 'Alpha summary' } },
    { ID: 3, Title: 'Second block', meta: { typeTitle: 'Content', summary: 'Beta summary' } },
    { ID: 5, Title: 'Third block', meta: { typeTitle: 'My Block', summary: 'Gamma summary' } },
  ],
  total: 3,
  limit: 20,
  offset: 0,
};

const types = {
  items: [
    { className: 'App\\MyBlock', title: 'My Block' },
    { className: 'DNADesign\\Elemental\\Models\\ElementContent', title: 'Content' },
  ],
  total: 2,
};

const pathOf = (url) => new URL(url, 'http://localhost').pathname;

const mockFetch = (listAnswer) => {
  global.fetch = jest.fn((url) => {
    const path = pathOf(url);
    let answer = { ok: false, status: 404, body: { errors: [{ code: 'not_found', value: 'Not found' }] } };
    if (path.endsWith('/admin/api/elemental/elemental-areas/1/elements/types')) {
      answer = { ok: true, status: 200, body: types };
    } else if (path.endsWith('/admin/api/elemental/elemental-areas/1/elements')) {
      answer = listAnswer;
    }
    return Promise.resolve({ ok: answer.ok, status: answer.status, json: () => Promise.resolve(answer.body) });
  });
};

const renderEditor = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <ElementEditor layout={{ area: 1 }} />
  </QueryClientProvider>
);

beforeEach(() => {
  window.ss = { config: {} };
});

test('blocks show in list order with their type, title and summary', async () => {
  mockFetch({ ok: true, status: 200, body: threeBlocks });
  renderEditor();
  await screen.findByText('First block');
  ['Second block', 'Third block', 'Alpha summary', 'Beta summary', 'Gamma summary'].forEach((text) => {
    expect(screen.getByText(text)).toBeTruthy();
  });
  expect(screen.getAllByText('My Block')).toHaveLength(2);
  expect(screen.getAllByText('Content')).toHaveLength(1);
  const following = (a, b) => screen.getByText(a).compareDocumentPosition(screen.getByText(b))
    & Node.DOCUMENT_POSITION_FOLLOWING;
  expect(following('First block', 'Second block')).toBeTruthy();
  expect(following('Second block', 'Third block')).toBeTruthy();
  const listCalls = global.fetch.mock.calls.filter(([url]) => (
    pathOf(url).endsWith('/admin/api/elemental/elemental-areas/1/elements')
  ));
  expect(listCalls.length).toBeGreaterThan(0);
  global.fetch.mock.calls.forEach(([, options]) => {
    expect((options && options.method) || 'GET').toBe('GET');
  });
  expect(screen.queryByRole('alert')).toBeNull();
});

test('an area with no blocks shows the empty message', async () => {
  mockFetch({ ok: true, status: 200, body: { items: [], total: 0, limit: 20, offset: 0 } });
  renderEditor();
  await screen.findByText(emptyMessage);
  expect(screen.queryByRole('alert')).toBeNull();
});

test('a list error shows the API message in an alert', async () => {
  mockFetch({
    ok: false,
    status: 403,
    body: { errors: [{ code: 'forbidden', value: 'You may not view this area.' }] },
  });
  renderEditor();
  const alert = await screen.findByRole('alert');
  expect(alert.textContent).toContain('You may not view this area.');
  expect(screen.queryByText(emptyMessage)).toBeNull();
});
