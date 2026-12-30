import { beforeEach, expect, it, vi } from 'vitest';

import { setAssignees } from './participant';

const db = vi.hoisted(() => ({ rpc: vi.fn(), remove: vi.fn(), insert: vi.fn() }));
vi.mock('@/lib/supabase', () => ({
  sessionClient: () => Promise.resolve({ rpc: db.rpc, from: () => ({ delete: () => ({ eq: db.remove }), insert: db.insert }) }),
}));
vi.spyOn(console, 'error').mockImplementation(() => undefined);

beforeEach(() => {
  for (const call of Object.values(db)) {
    call.mockReset().mockResolvedValue({ error: null });
  }
});

it('saves who had an item and their units in one call', async () => {
  expect(await setAssignees('papas', ['ana', 'benja'], { ana: 2 })).toEqual({ ok: true, data: null });
  expect(db.rpc).toHaveBeenCalledWith('set_item_participants', { item: 'papas', participant_ids: ['ana', 'benja'], units: [2, 1] });
  expect(db.remove).not.toHaveBeenCalled();
});

it('leaves the assignments alone when the database refuses', async () => {
  db.rpc.mockResolvedValue({ error: { code: '42501', message: 'no such item among your bills' } });
  expect(await setAssignees('papas', ['ana'], {})).toEqual({ ok: false, error: 'unexpected' });
  expect(db.remove).not.toHaveBeenCalled();
});

it('saves as before while the database has no function yet, but never drops units in silence', async () => {
  db.rpc.mockResolvedValue({ error: { code: 'PGRST202', message: 'Could not find the function' } });
  expect(await setAssignees('papas', ['ana'], {})).toEqual({ ok: true, data: null });
  expect(db.insert).toHaveBeenCalledWith([{ item_id: 'papas', participant_id: 'ana' }]);
  db.remove.mockClear();
  expect(await setAssignees('papas', ['ana'], { ana: 2 })).toEqual({ ok: false, error: 'unexpected' });
  expect(db.remove).not.toHaveBeenCalled();
});
