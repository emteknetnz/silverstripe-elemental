/* global test, expect */

import { buildReorderItems } from '../reorder';

const originalItems = () => [{ ID: 11 }, { ID: 12 }, { ID: 13 }, { ID: 14 }];

test.each([
  {
    name: 'moving a block down returns the moved block and the blocks it passed',
    fromIndex: 0,
    toIndex: 2,
    expected: [{ ID: 12, Sort: 1 }, { ID: 13, Sort: 2 }, { ID: 11, Sort: 3 }],
  },
  {
    name: 'moving a block up',
    fromIndex: 3,
    toIndex: 1,
    expected: [{ ID: 14, Sort: 2 }, { ID: 12, Sort: 3 }, { ID: 13, Sort: 4 }],
  },
  {
    name: 'moving a block to the first place',
    fromIndex: 2,
    toIndex: 0,
    expected: [{ ID: 13, Sort: 1 }, { ID: 11, Sort: 2 }, { ID: 12, Sort: 3 }],
  },
  {
    name: 'moving a block to the last place',
    fromIndex: 1,
    toIndex: 3,
    expected: [{ ID: 13, Sort: 2 }, { ID: 14, Sort: 3 }, { ID: 12, Sort: 4 }],
  },
  {
    name: 'a drop in the same place changes nothing',
    fromIndex: 2,
    toIndex: 2,
    expected: [],
  },
])('buildReorderItems: $name', ({ fromIndex, toIndex, expected }) => {
  const items = originalItems();
  expect(buildReorderItems(items, fromIndex, toIndex)).toEqual(expected);
  expect(items).toEqual(originalItems());
});
