import { beforeEach, expect, it, vi } from 'vitest';

import { updateItem } from './item';

const { update } = vi.hoisted(() => ({ update: vi.fn() }));
vi.mock('@/lib/supabase', () => {
  const query = { eq: () => query, select: () => query, single: () => Promise.resolve({ data: {}, error: null }) };
  update.mockReturnValue(query);
  return { sessionClient: () => Promise.resolve({ from: () => ({ update }) }) };
});

beforeEach(() => { update.mockClear(); });

it('saves a discount, and clears one', async () => {
  await updateItem('papas', { discount_percentage: 20, discount_amount: null });
  expect(update).toHaveBeenCalledWith({ discount_percentage: 20, discount_amount: null });
});

it.each([{ discount_percentage: 101 }, { discount_percentage: -1 }, { discount_percentage: 12.5 }, { discount_amount: -1 }])('refuses %o', async (patch) => {
  expect(await updateItem('papas', patch)).toEqual({ ok: false, error: 'invalidDiscount' });
  expect(update).not.toHaveBeenCalled();
});
