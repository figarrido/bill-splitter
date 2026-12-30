import { beforeEach, expect, it, vi } from 'vitest';

import { updateBillDiscount } from './bill';

const { update } = vi.hoisted(() => ({ update: vi.fn() }));
vi.mock('@/lib/supabase', () => {
  const query = { eq: () => query, select: () => query, single: () => Promise.resolve({ data: {}, error: null }) };
  update.mockReturnValue(query);
  return { sessionClient: () => Promise.resolve({ from: () => ({ update }) }) };
});

beforeEach(() => { update.mockClear(); });

it('saves a percentage with its cap, and clears it', async () => {
  await updateBillDiscount('b1', { discount_percentage: 30, discount_cap: 10000 });
  expect(update).toHaveBeenLastCalledWith({ discount_percentage: 30, discount_cap: 10000 });
  await updateBillDiscount('b1', { discount_percentage: null, discount_cap: null });
  expect(update).toHaveBeenLastCalledWith({ discount_percentage: null, discount_cap: null });
});

it.each([{ discount_percentage: 101 }, { discount_amount: -1 }, { discount_cap: -1 }, { discount_cap: 0.5 }])('refuses %o', async (patch) => {
  expect(await updateBillDiscount('b1', patch)).toEqual({ ok: false, error: 'invalidDiscount' });
  expect(update).not.toHaveBeenCalled();
});
