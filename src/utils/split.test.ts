import { describe, expect, it } from 'vitest';

import { givenOf, portionsOf, splitParts, switchTo, togglePortion, withUnits } from './split';

import type { ViewItem } from '@/types/index';

const item = (change: Partial<ViewItem> = {}): ViewItem => ({ item_id: 'x', name: 'Papas', price: 6000, quantity: 2, assignee_ids: [], units: {}, split: 'equal', portions: {}, ...change });
/** Each part as a fraction: "3/4". */
const parts = (change: Partial<ViewItem>) => {
  const { outOf, of } = splitParts(item(change));
  return Object.fromEntries([...of].map(([id, part]) => [id, `${part}/${outOf}`]));
};

describe('splitParts', () => {
  it('splits equally among whoever had it, whatever the quantity', () => {
    expect(parts({ quantity: 3, assignee_ids: ['ana', 'beto'] })).toEqual({ ana: '1/2', beto: '1/2' });
  });

  it('by units, gives each their units of the quantity, and leaves the rest', () => {
    expect(parts({ split: 'units', quantity: 3, assignee_ids: ['ana', 'beto'] })).toEqual({ ana: '1/3', beto: '1/3' });
    expect(parts({ split: 'units', quantity: 3, assignee_ids: ['ana', 'beto'], units: { ana: 2 } })).toEqual({ ana: '2/3', beto: '1/3' });
  });

  it('stays in proportion when more units were given than there are', () => {
    expect(parts({ split: 'units', quantity: 8, assignee_ids: ['ana', 'beto'], units: { ana: 5, beto: 4 } })).toEqual({ ana: '5/9', beto: '4/9' });
  });

  it('by portions, splits each one equally among its own people', () => {
    const portions = { ana: [1], beto: [1], coti: [1], maxi: [2], diego: [2] };
    expect(parts({ split: 'portions', assignee_ids: Object.keys(portions), portions })).toEqual({ ana: '2/12', beto: '2/12', coti: '2/12', maxi: '3/12', diego: '3/12' });
    // In both plates, and the third with nobody
    expect(parts({ split: 'portions', quantity: 3, assignee_ids: ['ana', 'beto'], portions: { ana: [1, 2], beto: [2] } })).toEqual({ ana: '3/6', beto: '1/6' });
  });

  it('reads an item from a database behind the app: uneven units say it', () => {
    expect(parts({ split: undefined, quantity: 3, assignee_ids: ['ana'], units: { ana: 2 } })).toEqual({ ana: '2/3' });
    expect(parts({ split: undefined, quantity: 3, assignee_ids: ['ana'] })).toEqual({ ana: '1/1' });
  });
});

describe('portionsOf', () => {
  const three = { split: 'portions', assignee_ids: ['ana', 'beto', 'coti'], portions: { ana: [1], beto: [2], coti: [3] } } as const satisfies Partial<ViewItem>;
  const numbers = (change: Partial<ViewItem>) => portionsOf(item({ ...three, ...change })).map((portion) => portion.number);

  it('has one for each of the quantity, with nobody when nobody shared it', () => {
    expect(portionsOf(item({ split: 'portions', assignee_ids: ['ana'], portions: { ana: [2] } }))).toEqual([{ number: 1, ids: [] }, { number: 2, ids: ['ana'] }]);
  });

  it('keeps those beyond the quantity while they have people', () => {
    expect(numbers({ quantity: 2 })).toEqual([1, 2, 3]);
    expect(givenOf(item({ ...three, quantity: 2 }))).toBe(3);
  });

  it('counts one beyond the quantity in the place of an empty one', () => {
    expect(numbers({ quantity: 2, assignee_ids: ['ana', 'coti'], portions: { ana: [1], coti: [3] } })).toEqual([1, 3]);
    expect(numbers({ quantity: 1, assignee_ids: ['coti'], portions: { coti: [3] } })).toEqual([3]);
  });
});

describe('changes', () => {
  it('takes somebody off at zero units', () => {
    const one = item({ split: 'units', assignee_ids: ['ana'] });
    expect(withUnits(one, 'beto', 1)).toMatchObject({ assignee_ids: ['ana', 'beto'], units: { beto: 1 } });
    expect(withUnits({ ...one, units: { ana: 2 } }, 'ana', 0)).toMatchObject({ assignee_ids: [], units: {} });
  });

  it('puts somebody in a portion and out of it, and off the item with the last one', () => {
    const one = togglePortion(item({ split: 'portions' }), 'ana', 2);
    expect(one).toMatchObject({ assignee_ids: ['ana'], portions: { ana: [2] } });
    const both = togglePortion(item(one), 'ana', 1);
    expect(both.portions).toEqual({ ana: [1, 2] });
    expect(togglePortion(item({ ...both, portions: { ana: [2] } }), 'ana', 2)).toMatchObject({ assignee_ids: [], portions: {} });
  });

  it('starts the other way from who had it, as far as it says so', () => {
    const equal = item({ quantity: 3, assignee_ids: ['ana', 'beto'] });
    expect(switchTo(equal, 'units')).toEqual({ split: 'units', assignee_ids: ['ana', 'beto'], units: {}, portions: {} });
    // Five can't have one each of three
    expect(switchTo({ ...equal, assignee_ids: ['a', 'b', 'c', 'd', 'e'] }, 'units').assignee_ids).toEqual([]);
    expect(switchTo(equal, 'portions')).toEqual({ split: 'portions', assignee_ids: [], units: {}, portions: {} });
    const uneven = item({ quantity: 3, split: 'units', assignee_ids: ['ana', 'beto'], units: { ana: 2 } });
    expect(switchTo(uneven, 'portions')).toMatchObject({ assignee_ids: ['ana', 'beto'], units: {}, portions: { ana: [1, 2], beto: [3] } });
    expect(switchTo(uneven, 'equal')).toEqual({ split: 'equal', assignee_ids: ['ana', 'beto'], units: {}, portions: {} });
  });
});
