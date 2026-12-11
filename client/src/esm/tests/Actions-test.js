/* global jest, test, expect, window, global, beforeEach, document, Node */

import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { loadModule } from 'containers/AdminShell/moduleLoader';
import ElementEditor from '../ElementEditor';

jest.mock('lib/Injector', () => ({
  __esModule: true,
  default: { component: { get: () => jest.requireActual('components/TextField/TextField').default } },
}));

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
const mockFetch = ({ postAnswers = {}, rowsAfterPost } = {}) => {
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
      const items = hasPosted && rowsAfterPost ? rowsAfterPost : listRows;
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

const listGets = () => callsOf('GET').filter(([url]) => pathOf(url).endsWith(LIST_PATH));

const makeClient = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });

const renderEditor = (props = {}) => render(
  <QueryClientProvider client={makeClient()}>
    <ElementEditor layout={{ area: 1 }} {...props} />
  </QueryClientProvider>
);

const openMenu = (index) => fireEvent.click(screen.getAllByRole('button', { name: 'View actions' })[index]);

const expectRefetched = (countBefore) => waitFor(() => expect(listGets().length).toBeGreaterThan(countBefore));

const expectInRowOf = (node, id) => expect(node.closest('[data-element-id]').getAttribute('data-element-id')).toBe(id);

const expectOnePost = (path) => {
  expect(callsOf('POST')).toHaveLength(1);
  const [url, options] = callsOf('POST')[0];
  expect(pathOf(url)).toBe(path);
  return options;
};

const newBlockRow = {
  ID: 9,
  Title: '',
  meta: { typeTitle: 'My Block', summary: '', status: 'draft', can: allCan },
};

beforeEach(() => {
  window.ss = {
    config: { apiUrl: '/admin/api', SecurityID: 'abc123', routerBase: '/admin', baseUrl: '/', adminUrl: 'admin/' },
  };
  window.confirm = jest.fn(() => true);
});

test.each([
  { name: 'publish', blockIndex: 0, id: 7, label: 'Publish' },
  { name: 'unpublish', blockIndex: 1, id: 3, label: 'Unpublish' },
])('$name posts to the block action address and refetches the list', async ({ blockIndex, id, label }) => {
  mockFetch({ postAnswers: { [`${BLOCK_PATH}/${id}:${label.toLowerCase()}`]: { ok: true, status: 200, body: makeRecord(id, 'Block') } } });
  renderEditor();
  await screen.findByText('First block');
  const listGetsBefore = listGets().length;
  openMenu(blockIndex);
  fireEvent.click(screen.getByRole('menuitem', { name: label }));
  await waitFor(() => expect(callsOf('POST')).toHaveLength(1));
  const options = expectOnePost(`${BLOCK_PATH}/${id}:${label.toLowerCase()}`);
  expect(JSON.parse(options.body)).toEqual({});
  expect(options.headers['X-SecurityID']).toBe('abc123');
  await expectRefetched(listGetsBefore);
  expect(callsOf('PATCH')).toHaveLength(0);
  expect(callsOf('DELETE')).toHaveLength(0);
});

test('duplicate posts to its address and refetches, and the copy shows after the block', async () => {
  const copyRow = { ...newBlockRow, Title: 'First block copy', meta: { ...newBlockRow.meta, summary: 'Alpha summary' } };
  mockFetch({
    postAnswers: { [`${BLOCK_PATH}/7:duplicate`]: { ok: true, status: 201, body: makeRecord(9, 'First block') } },
    rowsAfterPost: [listRows[0], copyRow, listRows[1], listRows[2]],
  });
  renderEditor();
  await screen.findByText('First block');
  const listGetsBefore = listGets().length;
  openMenu(0);
  fireEvent.click(screen.getByRole('menuitem', { name: 'Duplicate' }));
  const copy = await screen.findByRole('button', { name: /First block copy/ });
  const options = expectOnePost(`${BLOCK_PATH}/7:duplicate`);
  expect(JSON.parse(options.body)).toEqual({});
  await expectRefetched(listGetsBefore);
  const original = screen.getByRole('button', { name: /First block$/ });
  expect(original.compareDocumentPosition(copy) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(copy.compareDocumentPosition(screen.getByRole('button', { name: /Second block/ })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

test('archive asks to confirm in the row, and Cancel sends nothing', async () => {
  const prompt = 'Are you sure you want to send this block to the archive?';
  mockFetch();
  renderEditor();
  await screen.findByText('First block');
  openMenu(0);
  fireEvent.click(screen.getByRole('menuitem', { name: 'Archive' }));
  expect(callsOf('POST')).toHaveLength(0);
  expect(window.confirm).not.toHaveBeenCalled();
  expectInRowOf(screen.getByText(prompt), '7');
  expect(screen.getByRole('button', { name: 'Archive' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.queryByText(prompt)).toBeNull();
  expect(callsOf('POST')).toHaveLength(0);
  expect(screen.getByText('First block')).toBeTruthy();
});

test('archive confirmed posts, refetches and the block goes', async () => {
  mockFetch({
    postAnswers: { [`${BLOCK_PATH}/3:archive`]: { ok: true, status: 204, body: null } },
    rowsAfterPost: [listRows[0], listRows[2]],
  });
  renderEditor();
  await screen.findByText('Second block');
  const listGetsBefore = listGets().length;
  openMenu(1);
  fireEvent.click(screen.getByRole('menuitem', { name: 'Archive' }));
  expect(screen.getByText('Warning: This block will be unpublished before being sent to the archive. Are you sure you want to proceed?')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Archive' }));
  await waitFor(() => expect(callsOf('POST')).toHaveLength(1));
  const options = expectOnePost(`${BLOCK_PATH}/3:archive`);
  expect(JSON.parse(options.body)).toEqual({});
  await expectRefetched(listGetsBefore);
  await waitFor(() => expect(screen.queryByText('Second block')).toBeNull());
  expect(screen.getByText('First block')).toBeTruthy();
  expect(screen.getByText('Third block')).toBeTruthy();
  expect(window.confirm).not.toHaveBeenCalled();
});

test('an item is hidden when its meta.can flag is false', async () => {
  mockFetch();
  renderEditor();
  await screen.findByText('First block');
  openMenu(1);
  expect(screen.queryByRole('menuitem', { name: 'Publish' })).toBeNull();
  ['Unpublish', 'Duplicate', 'Archive'].forEach((name) => {
    expect(screen.getByRole('menuitem', { name })).toBeTruthy();
  });
  expect(screen.getAllByRole('menuitem')).toHaveLength(3);
});

test('a block whose meta.can flags are all true lists every action in order', async () => {
  mockFetch();
  renderEditor();
  await screen.findByText('First block');
  openMenu(0);
  const items = within(screen.getByRole('menu')).getAllByRole('menuitem');
  expect(items.map((item) => item.textContent.trim())).toEqual(['Publish', 'Unpublish', 'Duplicate', 'Archive']);
});

test('a failed action shows the API message in an alert in the row and does not refetch', async () => {
  mockFetch({
    postAnswers: {
      [`${BLOCK_PATH}/7:publish`]: {
        ok: false,
        status: 422,
        body: { errors: [{ code: 'publish_failed', value: 'The block could not be published.' }] },
      },
    },
  });
  renderEditor();
  await screen.findByText('First block');
  const listGetsBefore = listGets().length;
  openMenu(0);
  fireEvent.click(screen.getByRole('menuitem', { name: 'Publish' }));
  const alert = await screen.findByRole('alert');
  expect(alert.textContent).toContain('The block could not be published.');
  expectInRowOf(alert, '7');
  expect(listGets()).toHaveLength(listGetsBefore);
});

test('add sends POST to the list with the chosen ClassName and opens the new block', async () => {
  mockFetch({
    postAnswers: { [LIST_PATH]: { ok: true, status: 201, body: makeRecord(9, '') } },
    rowsAfterPost: [...listRows, newBlockRow],
  });
  const { default: AddBlockButton } = await import('../AddBlockButton');
  await loadModule('/actions-add-block-button.js', () => Promise.resolve({ default: AddBlockButton }));
  renderEditor({ field: { data: { layout: { area: 1 }, slots: { toolbar: ['/actions-add-block-button.js'] } } } });
  await screen.findByText('First block');
  expect(screen.queryByRole('button', { name: 'Content' })).toBeNull();
  const listGetsBefore = listGets().length;
  fireEvent.click(await screen.findByRole('button', { name: 'Add new block' }));
  fireEvent.click(await screen.findByRole('button', { name: 'My Block' }));
  await waitFor(() => expect(callsOf('POST')).toHaveLength(1));
  const options = expectOnePost(LIST_PATH);
  expect(JSON.parse(options.body)).toEqual({ ClassName: 'App\\MyBlock' });
  expect(options.headers['X-SecurityID']).toBe('abc123');
  await expectRefetched(listGetsBefore);
  await waitFor(() => expect(screen.getByRole('button', { name: /Untitled My Block block/ }).getAttribute('aria-expanded')).toBe('true'));
  expect(callsOf('GET').map(([url]) => pathOf(url))).toContain(`${BLOCK_PATH}/9/schema`);
  expect(screen.queryByRole('button', { name: 'Content' })).toBeNull();
  ['First block', 'Second block', 'Third block'].forEach((title) => {
    expect(screen.getByRole('button', { name: new RegExp(title) }).getAttribute('aria-expanded')).toBe('false');
  });
});

test('the header shows the block status from meta.status', async () => {
  mockFetch();
  renderEditor();
  await screen.findByText('First block');
  const draft = screen.getAllByTitle('Item has not been published yet');
  expect(draft).toHaveLength(1);
  expectInRowOf(draft[0], '7');
  const modified = screen.getAllByTitle('Item has unpublished changes');
  expect(modified).toHaveLength(1);
  expectInRowOf(modified[0], '5');
  const publishedRow = document.querySelector('[data-element-id="3"]');
  expect(within(publishedRow).queryByTitle('Item has not been published yet')).toBeNull();
  expect(within(publishedRow).queryByTitle('Item has unpublished changes')).toBeNull();
  const statusTexts = screen.queryAllByRole('status').map((node) => node.textContent);
  expect(statusTexts).not.toContain('Item has not been published yet');
  expect(statusTexts).not.toContain('Item has unpublished changes');
});
