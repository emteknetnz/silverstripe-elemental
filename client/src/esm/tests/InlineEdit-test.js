/* global jest, test, expect, window, global, beforeEach, Node */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RhfAdapter, useFieldValue, useFormState } from '@silverstripe/admin';
import ElementEditor from '../ElementEditor';

jest.mock('lib/Injector', () => ({
  __esModule: true,
  default: { component: { get: () => jest.requireActual('components/TextField/TextField').default } },
}));

const LIST_PATH = '/admin/api/elemental/elemental-areas/1/elements';
const BLOCK_PATH = '/admin/api/elemental/elements';

const listRows = [
  { ID: 7, Title: 'First block', meta: { typeTitle: 'My Block', summary: 'Alpha summary' } },
  { ID: 3, Title: 'Second block', meta: { typeTitle: 'Content', summary: 'Beta summary' } },
  { ID: 5, Title: 'Third block', meta: { typeTitle: 'My Block', summary: 'Gamma summary' } },
];

const types = {
  items: [
    { className: 'App\\MyBlock', title: 'My Block' },
    { className: 'DNADesign\\Elemental\\Models\\ElementContent', title: 'Content' },
  ],
  total: 2,
};

const blockTitles = { 7: 'First block', 5: 'Third block' };

const makeSchemaBody = (id) => {
  const prefix = `Form_ApiForm_elements_${id}`;
  const group = {
    name: 'Title',
    id: `${prefix}_Title_Group`,
    component: 'TextCheckboxGroupField',
    schemaType: 'Structural',
    title: 'Title',
    data: {},
    children: [
      { name: 'Title', id: `${prefix}_Title`, component: null, schemaType: 'Text', title: 'Title', attributes: {}, data: {} },
      { name: 'ShowTitle', id: `${prefix}_ShowTitle`, component: null, schemaType: 'Boolean', title: 'Displayed', attributes: {}, data: {} },
    ],
  };
  const myField = {
    name: 'MyField',
    id: `${prefix}_MyField`,
    component: null,
    schemaType: 'Text',
    title: 'My field',
    attributes: {},
    data: {},
  };
  const base = { message: null, data: {} };
  return {
    schema: { id: `ApiForm_elements_${id}`, name: `ApiForm_elements_${id}`, actions: [], fields: [group, myField] },
    state: {
      fields: [
        { ...base, id: `${prefix}_Title_Group`, name: 'Title', value: null },
        { ...base, id: `${prefix}_Title`, name: 'Title', value: blockTitles[id] },
        { ...base, id: `${prefix}_ShowTitle`, name: 'ShowTitle', value: false },
        { ...base, id: `${prefix}_MyField`, name: 'MyField', value: '' },
      ],
    },
  };
};

const makeRecord = (id, title) => ({
  ID: id,
  Title: title,
  ShowTitle: false,
  MyField: '',
  meta: { className: 'MyBlock', extensions: [], slots: {}, can: { edit: true } },
  links: {},
});

const pathOf = (url) => new URL(url, 'http://localhost').pathname;

const respond = (ok, status, body) => Promise.resolve({ ok, status, json: () => Promise.resolve(body) });

// patchAnswer is the { ok, status, body } sent for a PATCH of block 7; renamed is the title the list shows after it
const mockFetch = ({ patchAnswer, renamed } = {}) => {
  let hasPatched = false;
  global.fetch = jest.fn((url, options = {}) => {
    const path = pathOf(url);
    const method = options.method || 'GET';
    if (method === 'PATCH') {
      hasPatched = true;
      return respond(patchAnswer.ok, patchAnswer.status, patchAnswer.body);
    }
    if (path.endsWith(`${LIST_PATH}/types`)) {
      return respond(true, 200, types);
    }
    if (path.endsWith(LIST_PATH)) {
      const items = listRows.map((row) => (
        hasPatched && renamed && row.ID === 7 ? { ...row, Title: renamed } : row
      ));
      return respond(true, 200, { items, total: 3, limit: 20, offset: 0 });
    }
    const match = path.match(/\/admin\/api\/elemental\/elements\/(\d+)(\/schema)?$/);
    if (match && blockTitles[match[1]]) {
      const id = Number(match[1]);
      return respond(true, 200, match[2] ? makeSchemaBody(id) : makeRecord(id, blockTitles[id]));
    }
    return respond(false, 404, { errors: [{ code: 'not_found', value: 'Not found' }] });
  });
};

const callsOf = (method) => global.fetch.mock.calls.filter(([, options]) => ((options && options.method) || 'GET') === method);

const listGets = () => callsOf('GET').filter(([url]) => pathOf(url).endsWith(LIST_PATH));

const patchCalls = () => callsOf('PATCH');

const makeClient = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });

const renderEditor = () => render(
  <QueryClientProvider client={makeClient()}>
    <ElementEditor layout={{ area: 1 }} />
  </QueryClientProvider>
);

const getToggle = (title) => screen.getByRole('button', { name: new RegExp(title) });

const openBlock = async (title) => {
  await screen.findByText(title);
  fireEvent.click(getToggle(title));
};

const waitForTextbox = (name, value) => waitFor(() => expect(screen.getByRole('textbox', { name }).value).toBe(value));

const rejectedPatch = {
  ok: false,
  status: 422,
  body: {
    status: 'error',
    errors: [{ type: 'error', code: 'validation_failed', value: 'My field cannot be bad', field: 'MyField' }],
  },
};

beforeEach(() => {
  window.ss = {
    config: { apiUrl: '/admin/api', SecurityID: 'abc123', routerBase: '/admin', baseUrl: '/', adminUrl: 'admin/' },
  };
});

test('the header button opens the block record form and closes it again', async () => {
  mockFetch();
  renderEditor();
  await screen.findByText('First block');
  expect(getToggle('First block').getAttribute('aria-expanded')).toBe('false');
  expect(screen.queryByRole('textbox', { name: 'Title' })).toBeNull();
  expect(global.fetch.mock.calls.filter(([url]) => pathOf(url).includes(`${BLOCK_PATH}/`))).toHaveLength(0);
  fireEvent.click(getToggle('First block'));
  await waitForTextbox('Title', 'First block');
  expect(screen.getByRole('textbox', { name: 'My field' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Save' })).toBeTruthy();
  expect(getToggle('First block').getAttribute('aria-expanded')).toBe('true');
  expect(getToggle('Second block').getAttribute('aria-expanded')).toBe('false');
  expect(getToggle('Third block').getAttribute('aria-expanded')).toBe('false');
  const getPaths = callsOf('GET').map(([url]) => pathOf(url));
  expect(getPaths).toContain(`${BLOCK_PATH}/7/schema`);
  expect(getPaths).toContain(`${BLOCK_PATH}/7`);
  expect(patchCalls()).toHaveLength(0);
  fireEvent.click(getToggle('First block'));
  expect(getToggle('First block').getAttribute('aria-expanded')).toBe('false');
  expect(screen.queryByRole('textbox', { name: 'Title' })).toBeNull();
});

test('Save sends PATCH to the block address, refetches the list and leaves the block open', async () => {
  mockFetch({
    patchAnswer: { ok: true, status: 200, body: makeRecord(7, 'Renamed block') },
    renamed: 'Renamed block',
  });
  renderEditor();
  await openBlock('First block');
  await waitForTextbox('Title', 'First block');
  const listGetsBeforeSave = listGets().length;
  fireEvent.change(screen.getByRole('textbox', { name: 'Title' }), { target: { value: 'Renamed block' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(screen.queryAllByRole('status').filter((node) => node.textContent === 'Saved')).toHaveLength(1));
  expect(patchCalls()).toHaveLength(1);
  const [url, options] = patchCalls()[0];
  expect(pathOf(url)).toBe(`${BLOCK_PATH}/7`);
  expect(JSON.parse(options.body)).toEqual({ Title: 'Renamed block' });
  expect(options.headers['X-SecurityID']).toBe('abc123');
  await waitFor(() => expect(listGets().length).toBeGreaterThan(listGetsBeforeSave));
  await waitFor(() => expect(screen.getByRole('button', { name: /Renamed block/ })).toBeTruthy());
  expect(screen.queryAllByRole('button', { expanded: true })).toHaveLength(1);
  expect(screen.getByRole('textbox', { name: 'Title' }).value).toBe('Renamed block');
});

test('a 422 shows the message on the field and the block stays open', async () => {
  mockFetch({ patchAnswer: rejectedPatch });
  renderEditor();
  await openBlock('First block');
  await waitForTextbox('My field', '');
  fireEvent.change(screen.getByRole('textbox', { name: 'My field' }), { target: { value: 'bad' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await screen.findByText('My field cannot be bad');
  expect(screen.getAllByText('My field cannot be bad')).toHaveLength(1);
  expect(getToggle('First block').getAttribute('aria-expanded')).toBe('true');
  expect(screen.getByRole('textbox', { name: 'My field' }).value).toBe('bad');
  expect(screen.queryAllByRole('status').filter((node) => node.textContent === 'Saved')).toHaveLength(0);
  expect(patchCalls()).toHaveLength(1);
  const [url, options] = patchCalls()[0];
  expect(pathOf(url)).toBe(`${BLOCK_PATH}/7`);
  expect(JSON.parse(options.body)).toEqual({ MyField: 'bad' });
});

test('with two blocks open, a failed save shows the message on that block only', async () => {
  mockFetch({ patchAnswer: rejectedPatch });
  renderEditor();
  await openBlock('First block');
  await waitForTextbox('My field', '');
  fireEvent.click(getToggle('Third block'));
  await waitFor(() => expect(screen.getAllByRole('textbox', { name: 'My field' })).toHaveLength(2));
  fireEvent.change(screen.getAllByRole('textbox', { name: 'My field' })[0], { target: { value: 'bad' } });
  fireEvent.click(screen.getAllByRole('button', { name: 'Save' })[0]);
  const message = await screen.findByText('My field cannot be bad');
  expect(screen.getAllByText('My field cannot be bad')).toHaveLength(1);
  expect(getToggle('First block').compareDocumentPosition(message) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(message.compareDocumentPosition(getToggle('Third block')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(screen.queryAllByRole('button', { expanded: true })).toHaveLength(2);
  expect(screen.getAllByRole('textbox', { name: 'My field' })[1].value).toBe('');
  expect(patchCalls()).toHaveLength(1);
  expect(pathOf(patchCalls()[0][0])).toBe(`${BLOCK_PATH}/7`);
});

test('inside an outer page form, typing in the block Title leaves the outer form untouched', async () => {
  mockFetch({ patchAnswer: { ok: true, status: 200, body: makeRecord(7, 'Typed in block') } });
  const outerSubmit = jest.fn();
  const Probe = () => {
    const value = useFieldValue('Title');
    const { isDirty } = useFormState();
    return (
      <div>
        <p>{`Outer title: ${value}`}</p>
        <p>{`Outer dirty: ${String(isDirty)}`}</p>
      </div>
    );
  };
  render(
    <QueryClientProvider client={makeClient()}>
      <RhfAdapter defaultValues={{ Title: 'Page title' }} onSubmit={outerSubmit}>
        <Probe />
        <ElementEditor layout={{ area: 1 }} />
      </RhfAdapter>
    </QueryClientProvider>
  );
  await openBlock('First block');
  await waitForTextbox('Title', 'First block');
  fireEvent.change(screen.getByRole('textbox', { name: 'Title' }), { target: { value: 'Typed in block' } });
  expect(screen.getByText('Outer title: Page title')).toBeTruthy();
  expect(screen.getByText('Outer dirty: false')).toBeTruthy();
  expect(screen.getByRole('textbox', { name: 'Title' }).value).toBe('Typed in block');
  expect(screen.getAllByRole('textbox', { name: 'Title' })).toHaveLength(1);
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(patchCalls()).toHaveLength(1));
  const [url, options] = patchCalls()[0];
  expect(pathOf(url)).toBe(`${BLOCK_PATH}/7`);
  expect(JSON.parse(options.body)).toEqual({ Title: 'Typed in block' });
  expect(outerSubmit).not.toHaveBeenCalled();
  expect(screen.getByText('Outer title: Page title')).toBeTruthy();
});
