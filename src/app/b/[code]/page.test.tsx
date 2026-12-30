import { expect, it, vi } from 'vitest';

import EditBillPage from './edit/page';
import SummaryPage from './page';

const { getBillByCode, viewBill } = vi.hoisted(() => ({ getBillByCode: vi.fn(), viewBill: vi.fn() }));
vi.mock('@/actions/bill', () => ({ getBillByCode, viewBill }));
vi.mock('next/headers', () => ({ cookies: () => Promise.resolve(new Map()), headers: () => Promise.resolve({ get: () => null }) }));
vi.mock('next/navigation', () => ({
  notFound: () => { throw new Error('404'); },
  redirect: (to: string) => { throw new Error(`307 ${to}`); },
  usePathname: () => '/b/c1',
  useRouter: () => ({}),
}));

const params = Promise.resolve({ code: 'c1' });

it('answers "not found" only for a bill that does not exist; a failed read is an error to try again', async () => {
  viewBill.mockResolvedValue({ ok: false, error: 'billNotFound' });
  await expect(SummaryPage({ params })).rejects.toThrow('404');
  viewBill.mockResolvedValue({ ok: false, error: 'unexpected' });
  await expect(SummaryPage({ params })).rejects.toThrow('unexpected');
});

it('sends anyone but the organizer from the edit address to the view link, and says when the read failed', async () => {
  getBillByCode.mockResolvedValue({ ok: false, error: 'billNotFound' });
  await expect(EditBillPage({ params })).rejects.toThrow('307 /b/c1');
  getBillByCode.mockResolvedValue({ ok: false, error: 'unexpected' });
  await expect(EditBillPage({ params })).rejects.toThrow('unexpected');
});
