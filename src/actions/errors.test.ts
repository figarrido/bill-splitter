import { beforeEach, expect, it, vi } from 'vitest';

import { createBill, getBillByCode } from './bill';
import { addParticipant } from './participant';

const { answer } = vi.hoisted(() => ({ answer: vi.fn() }));
vi.mock('@/lib/supabase', () => {
  const query = { insert: () => query, upsert: () => query, select: () => query, eq: () => query, single: answer };
  return { sessionClient: () => Promise.resolve({ from: () => query }), userId: () => Promise.resolve('ana') };
});
const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);

beforeEach(() => { log.mockClear(); });

it("keeps the database's own message in the log, away from the screen", async () => {
  answer.mockResolvedValue({ data: null, error: { code: '42501', message: 'permission denied for table bills' } });
  expect(await createBill('Cumple')).toEqual({ ok: false, error: 'unexpected' });
  expect(log).toHaveBeenCalledWith('Action failed:', 'permission denied for table bills');
});

it('does the same when the database does not answer', async () => {
  answer.mockRejectedValue(new Error('fetch failed'));
  expect(await createBill('Cumple')).toEqual({ ok: false, error: 'unexpected' });
  expect(log).toHaveBeenCalledWith('Action failed:', 'fetch failed');
});

it('says which mistake a person can fix', async () => {
  answer.mockResolvedValue({ data: null, error: { code: '23505', message: 'duplicate key value' } });
  expect(await addParticipant('b1', 'Ana', 'p1')).toEqual({ ok: false, error: 'participantExists' });
  answer.mockResolvedValue({ data: null, error: { code: 'PGRST116', message: '0 rows' } });
  expect(await getBillByCode('c1')).toEqual({ ok: false, error: 'billNotFound' });
  expect(log).not.toHaveBeenCalled();
});
