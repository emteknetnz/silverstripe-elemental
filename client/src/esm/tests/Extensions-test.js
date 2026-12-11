/* global jest, test, expect, window, global, beforeEach, Node */

import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { loadModule } from 'containers/AdminShell/moduleLoader';
import ElementEditor from '../ElementEditor';

jest.mock('lib/Injector', () => ({
  __esModule: true,
  default: { component: { get: () => jest.requireActual('components/TextField/TextField').default } },
}));

const seed = (url, component) => loadModule(url, () => Promise.resolve({ default: component }));

const seedExtension = (url, extension) => loadModule(url, () => Promise.resolve({ default: extension }));

const LIST_PATH = '/admin/api/elemental/elemental-areas/1/elements';
const BLOCK_PATH = '/admin/api/elemental/elements';

const allCan = { publish: true, unpublish: true, duplicate: true, archive: true };

const listRows = [
  { ID: 7, Title: 'First block', meta: { typeTitle: 'My Block', summary: 'Alpha summary', status: 'draft', can: allCan } },
  {
    ID: 3,
    Title: 'Second block',
    meta: {
      typeTitle: 'Content',
      summary: 'Beta summary',
      status: 'published',
      can: { publish: false, unpublish: true, duplicate: true, archive: true },
    },
  },
  { ID: 5, Title: 'Third block', meta: { typeTitle: 'My Block', summary: 'Gamma summary', status: 'modified', can: allCan } },
];

const types = {
  items: [
    { className: 'App\\MyBlock', title: 'My Block' },
    { className: 'DNADesign\\Elemental\\Models\\ElementContent', title: 'Content' },
  ],
  total: 2,
};

const blockTitles = { 7: 'First block', 5: 'Third block', 9: '' };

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

// postAnswers maps a POST path to { ok, status, body }; rowsAfterPost is the list once any POST has happened
const mockFetch = ({ postAnswers = {}, rowsAfterPost, rows = listRows } = {}) => {
  let hasPosted = false;
  global.fetch = jest.fn((url, options = {}) => {
    const path = pathOf(url);
    const method = options.method || 'GET';
    if (method === 'POST') {
      hasPosted = true;
      const answer = postAnswers[path];
      return answer ? respond(answer.ok, answer.status, answer.body) : respond(false, 404, { errors: [] });
    }
    if (path.endsWith(`${LIST_PATH}/types`)) {
      return respond(true, 200, types);
    }
    if (path.endsWith(LIST_PATH)) {
      const items = hasPosted && rowsAfterPost ? rowsAfterPost : rows;
      return respond(true, 200, { items, total: items.length, limit: 20, offset: 0 });
    }
    const match = path.match(/\/admin\/api\/elemental\/elements\/(\d+)(\/schema)?$/);
    if (match && blockTitles[match[1]] !== undefined) {
      const id = Number(match[1]);
      return respond(true, 200, match[2] ? makeSchemaBody(id) : makeRecord(id, blockTitles[id]));
    }
    return respond(false, 404, { errors: [{ code: 'not_found', value: 'Not found' }] });
  });
};

const callsOf = (method) => global.fetch.mock.calls.filter(([, options]) => ((options && options.method) || 'GET') === method);

const makeClient = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });

const expectOnePost = (path) => {
  expect(callsOf('POST')).toHaveLength(1);
  const [url, options] = callsOf('POST')[0];
  expect(pathOf(url)).toBe(path);
  return options;
};


const withExtension = (url) => listRows.map((row) => ({
  ...row,
  meta: { ...row.meta, extensions: [url] },
  links: { self: `${BLOCK_PATH}/${row.ID}` },
}));

const renderEditor = (props = {}) => render(
  <QueryClientProvider client={makeClient()}>
    <ElementEditor layout={{ area: 1 }} {...props} />
  </QueryClientProvider>
);

const openMenu = (index) => fireEvent.click(screen.getAllByRole('button', { name: 'View actions' })[index]);

const makeCopyLinkExtension = (copied) => ({
  updateActionMenu: (items, block) => [
    ...items.filter((item) => item.name !== 'duplicate'),
    { name: 'copy-link', label: 'Copy link', onClick: () => copied.push(block) },
  ],
});

const toolbarField = (...urls) => ({ data: { layout: { area: 1 }, slots: { toolbar: urls } } });

beforeEach(() => {
  window.ss = {
    config: { apiUrl: '/admin/api', SecurityID: 'abc123', routerBase: '/admin', baseUrl: '/', adminUrl: 'admin/' },
  };
  window.confirm = jest.fn(() => true);
});

test('an extension removes duplicate and adds copy-link, and choosing it calls onClick with the block row', async () => {
  const copied = [];
  await seedExtension('/t7-block-ext.js', makeCopyLinkExtension(copied));
  mockFetch({ rows: withExtension('/t7-block-ext.js') });
  renderEditor();
  await screen.findByText('First block');
  openMenu(0);
  await screen.findByRole('menuitem', { name: 'Copy link' });
  const menu = screen.getByRole('menu');
  expect(within(menu).getAllByRole('menuitem').map((item) => item.textContent.trim())).toEqual(['Publish', 'Unpublish', 'Archive', 'Copy link']);
  fireEvent.click(screen.getByRole('menuitem', { name: 'Copy link' }));
  expect(copied).toHaveLength(1);
  expect(copied[0].ID).toBe(7);
  expect(copied[0].links.self).toBe(`${BLOCK_PATH}/7`);
  expect(callsOf('POST')).toHaveLength(0);
});

test('a core item still runs its action when an extension has changed the menu', async () => {
  await seedExtension('/t8-block-ext.js', makeCopyLinkExtension([]));
  mockFetch({
    rows: withExtension('/t8-block-ext.js'),
    postAnswers: { [`${BLOCK_PATH}/7:publish`]: { ok: true, status: 200, body: makeRecord(7, 'Block') } },
  });
  renderEditor();
  await screen.findByText('First block');
  openMenu(0);
  await screen.findByRole('menuitem', { name: 'Copy link' });
  fireEvent.click(screen.getByRole('menuitem', { name: 'Publish' }));
  await waitFor(() => expect(callsOf('POST')).toHaveLength(1));
  const options = expectOnePost(`${BLOCK_PATH}/7:publish`);
  expect(JSON.parse(options.body)).toEqual({});
});

test('the toolbar renders the toolbar slot components in order with area, types and onAdded and no built-in Add button', async () => {
  await seed('/t9-first.js', ({ area, types: blockTypes, onAdded }) => (
    <p>{`First ${area} ${blockTypes.map((type) => type.title).join(',')} ${typeof onAdded}`}</p>
  ));
  await seed('/t9-second.js', () => <p>Second</p>);
  mockFetch();
  renderEditor({ field: toolbarField('/t9-first.js', '/t9-second.js') });
  const first = await screen.findByText('First 1 My Block,Content function');
  const second = await screen.findByText('Second');
  expect(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Add new block' })).toBeNull();
});

test('the add button creates a block and passes the created record to onAdded', async () => {
  const { default: AddBlockButton } = await import('../AddBlockButton');
  const onAdded = jest.fn();
  mockFetch({ postAnswers: { [LIST_PATH]: { ok: true, status: 201, body: makeRecord(9, '') } } });
  render(<AddBlockButton area={1} types={types.items} onAdded={onAdded} />);
  fireEvent.click(await screen.findByRole('button', { name: 'Add new block' }));
  fireEvent.click(await screen.findByRole('button', { name: 'My Block' }));
  await waitFor(() => expect(onAdded).toHaveBeenCalledTimes(1));
  const options = expectOnePost(LIST_PATH);
  expect(JSON.parse(options.body)).toEqual({ ClassName: 'App\\MyBlock' });
  expect(onAdded.mock.calls[0][0].ID).toBe(9);
});
