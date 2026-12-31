import { beforeEach, expect, it, vi } from 'vitest';

import { setAssignees } from './participant';

import type { Assignment } from '@/types/index';

const rpc = vi.hoisted(() => vi.fn());
vi.mock('@/lib/supabase', () => ({ sessionClient: () => Promise.resolve({ rpc }) }));
vi.spyOn(console, 'error').mockImplementation(() => undefined);

beforeEach(() => { rpc.mockReset().mockResolvedValue({ error: null }); });

const had = { item: 'papas', participant_ids: ['ana', 'benja'], units: [2, 1] };
const uneven = { split: 'units', assignee_ids: ['ana', 'benja'], units: { ana: 2 }, portions: {} } as const satisfies Assignment;
const noFunction = { error: { code: 'PGRST202', message: 'Could not find the function' } };

it('saves who had an item and how it is split in one call', async () => {
  expect(await setAssignees('papas', uneven)).toEqual({ ok: true, data: null });
  await setAssignees('papas', { split: 'portions', assignee_ids: ['ana'], units: {}, portions: { ana: [1, 2] } });
  expect(rpc.mock.calls).toEqual([
    ['set_item_participants', { ...had, split: 'units', portions: {} }],
    ['set_item_participants', { item: 'papas', participant_ids: ['ana'], units: [1], split: 'portions', portions: { ana: [1, 2] } }],
  ]);
});

it('says it was not saved when the database refuses', async () => {
  rpc.mockResolvedValue({ error: { code: '42501', message: 'no such item among your bills' } });
  expect(await setAssignees('papas', uneven)).toEqual({ ok: false, error: 'unexpected' });
  expect(rpc).toHaveBeenCalledTimes(1);
});

it('saves as before while the database is behind, but never what it would read as something else', async () => {
  rpc.mockResolvedValueOnce(noFunction);
  expect(await setAssignees('papas', uneven)).toEqual({ ok: true, data: null });
  expect(rpc).toHaveBeenLastCalledWith('set_item_participants', had);
  rpc.mockClear().mockResolvedValue(noFunction);
  // One each of three, and a portion each: it would take both for equal parts
  expect(await setAssignees('papas', { ...uneven, units: {} })).toEqual({ ok: false, error: 'unexpected' });
  expect(await setAssignees('papas', { ...uneven, split: 'portions', units: {}, portions: { ana: [1], benja: [2] } })).toEqual({ ok: false, error: 'unexpected' });
  expect(rpc).toHaveBeenCalledTimes(2);
});
