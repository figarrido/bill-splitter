import { render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

import Home from './page';

const { getMyBills, signIn, userId } = vi.hoisted(() => ({ getMyBills: vi.fn(), signIn: vi.fn(), userId: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/actions/bill', () => ({ createBill: vi.fn(), getMyBills }));
vi.mock('@/lib/supabase', () => ({ sessionClient: () => Promise.resolve({}), userId }));
vi.mock('@/lib/signIn', () => ({ signIn }));

beforeEach(() => {
  vi.clearAllMocks();
  signIn.mockResolvedValue({ ok: true, data: null });
});

it('offers a new bill on a first visit, with no list, and signs nobody in: bots open this page too', async () => {
  userId.mockResolvedValue(undefined);
  getMyBills.mockResolvedValue({ ok: true, data: [] });

  render(await Home());

  expect(signIn).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Create Bill' })).toBeInTheDocument();
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
});

it("lists the organizer's bills, each linking to its edit page, without signing in again", async () => {
  userId.mockResolvedValue('ana');
  getMyBills.mockResolvedValue({ ok: true, data: [{ bill_id: 'b1', name: 'Cumple', share_token: 't1' }] });

  render(await Home());

  expect(screen.getByRole('link', { name: 'Cumple' })).toHaveAttribute('href', '/bills/t1/edit');
  expect(signIn).not.toHaveBeenCalled();
});

it('says so when the bills could not be read, and still offers a new one', async () => {
  userId.mockResolvedValue('ana');
  getMyBills.mockResolvedValue({ ok: false, error: 'boom' });

  render(await Home());

  expect(screen.getByRole('alert')).toHaveTextContent("couldn't load your bills");
  expect(screen.getByRole('button', { name: 'Create Bill' })).toBeInTheDocument();
});
