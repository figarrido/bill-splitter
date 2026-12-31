import { beforeEach, expect, it, vi } from 'vitest';

import { setSettled } from './participant';

const db = vi.hoisted(() => ({ update: vi.fn(), single: vi.fn() }));
vi.mock('@/lib/supabase', () => ({
  sessionClient: () => Promise.resolve({ from: () => ({ update: (row: unknown) => { db.update(row); return { eq: () => ({ select: () => ({ single: db.single }) }) }; } }) }),
}));
vi.spyOn(console, 'error').mockImplementation(() => undefined);

beforeEach(() => {
  db.update.mockReset();
  db.single.mockReset().mockResolvedValue({ error: null });
});

it('saves what the participant paid back, and nothing else', async () => {
  expect(await setSettled('ana', 12200)).toEqual({ ok: true, data: null });
  expect(db.update).toHaveBeenCalledWith({ settled_amount: 12200 });
});

it('says so when it reaches nobody: the policies hide a participant from everyone but the organizer', async () => {
  db.single.mockResolvedValue({ error: { code: 'PGRST116', message: 'The result contains 0 rows' } });
  expect(await setSettled('ana', null)).toEqual({ ok: false, error: 'unexpected' });
});

it('refuses an amount that is not whole pesos', async () => {
  for (const amount of [-1, 0.5, NaN]) {
    expect(await setSettled('ana', amount)).toEqual({ ok: false, error: 'unexpected' });
  }
  expect(db.update).not.toHaveBeenCalled();
});
