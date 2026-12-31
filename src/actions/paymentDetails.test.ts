import { beforeEach, expect, it, vi } from 'vitest';

import { updatePaymentDetails } from './participant';

import type { PaymentDetails } from '@/types/index';

const { update, answer } = vi.hoisted(() => ({ update: vi.fn(), answer: vi.fn() }));
vi.mock('@/lib/supabase', () => {
  const query = { eq: () => query, select: () => query, single: answer };
  update.mockReturnValue(query);
  return { sessionClient: () => Promise.resolve({ from: () => ({ update }) }) };
});
const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);

beforeEach(() => {
  update.mockClear();
  log.mockClear();
  answer.mockResolvedValue({ data: {}, error: null });
});

it('stores each one in its one form, and clears it', async () => {
  await updatePaymentDetails('ana', { transfer_rut: '12.345.678-5', transfer_account_number: '00-12', transfer_bank: '' });
  expect(update).toHaveBeenLastCalledWith({ transfer_rut: '12345678-5', transfer_account_number: '0012', transfer_bank: null });
});

it('writes nothing but the details, whatever the call carries', async () => {
  const crafted = { transfer_name: 'Ana', name: 'Beto', bill_id: 'other' };
  await updatePaymentDetails('ana', crafted);
  expect(update).toHaveBeenLastCalledWith({ transfer_name: 'Ana' });
});

it.each<[PaymentDetails, string]>([
  [{ transfer_rut: '12345678-4' }, 'invalidRut'],
  [{ transfer_name: 'Ana', payment_link: 'http://fintoc.com' }, 'invalidLink'],
  [{ payment_link: 'javascript:alert(1)' }, 'invalidLink'],
  [{ transfer_email: 'ana' }, 'invalidEmail'],
  [{ transfer_account_type: 'crypto' }, 'invalidDetail'],
])('refuses %o', async (patch, error) => {
  expect(await updatePaymentDetails('ana', patch)).toEqual({ ok: false, error });
  expect(update).not.toHaveBeenCalled();
});

it('never logs them, not even when the database repeats them in its answer', async () => {
  answer.mockResolvedValue({ data: null, error: { code: '23514', message: 'violates check constraint', details: 'Failing row contains (12345678-5)' } });
  expect(await updatePaymentDetails('ana', { transfer_rut: '12345678-5' })).toEqual({ ok: false, error: 'unexpected' });
  expect(JSON.stringify(log.mock.calls)).not.toContain('12345678');
});
