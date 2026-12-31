import { beforeEach, expect, it, vi } from 'vitest';

import { billMetadata, siteMetadata } from './linkPreview';

import type { BillView } from '@/types/index';

const { viewBill } = vi.hoisted(() => ({ viewBill: vi.fn() }));
vi.mock('@/actions/bill', () => ({ viewBill }));

const bill: BillView = {
  name: 'Cumple',
  tip_percentage: 10,
  is_organizer: false,
  participants: [{ participant_id: 'p1', name: 'Javiera' }],
  payer_id: 'p1',
  payment: { payment_link: 'https://fintoc.com/javi', transfer_name: 'Javiera Soto', transfer_rut: '12345678-5', transfer_bank: 'BancoEstado', transfer_account_number: '0098765' },
  items: [{ item_id: 'i1', name: 'Pisco sour', price: 18900, quantity: 2, assignee_ids: ['p1'] }],
};

beforeEach(() => {
  vi.clearAllMocks();
});

it("gives a view link the bill's name, the fixed description, and its own address", async () => {
  viewBill.mockResolvedValue({ ok: true, data: bill });

  expect(await billMetadata('t1')).toMatchObject({
    title: 'Cumple',
    description: 'Mira qué pediste y cuánto te toca pagar.',
    openGraph: { title: 'Cumple', description: 'Mira qué pediste y cuánto te toca pagar.', url: '/b/t1', locale: 'es_CL' },
  });
});

it("keeps everything but the bill's name out of the tags", async () => {
  viewBill.mockResolvedValue({ ok: true, data: bill });
  const tags = JSON.stringify(await billMetadata('t1'));

  viewBill.mockResolvedValue({ ok: true, data: { ...bill, tip_percentage: 0, is_organizer: true, participants: [], items: [], payer_id: null, payment: null } });

  expect(JSON.stringify(await billMetadata('t1'))).toBe(tags);
  expect(tags).not.toMatch(/Javiera|Pisco|18\.?900|fintoc|12\.?345|Estado|98765/);
});

it('says nothing about a bill it could not read, and keeps it out of search engines', async () => {
  viewBill.mockResolvedValue({ ok: false, error: 'billNotFound' });

  expect(await billMetadata('nope')).toEqual({ robots: { index: false } });
});

it('keeps bills out of search engines, but not the home page', async () => {
  viewBill.mockResolvedValue({ ok: true, data: bill });

  expect(await billMetadata('t1')).toMatchObject({ robots: { index: false } });
  expect(siteMetadata.robots).toBeUndefined();
});

it('uses the real address as the base everywhere', () => {
  expect(siteMetadata.metadataBase).toEqual(new URL('https://splitner.app'));
});
