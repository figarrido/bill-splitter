import { render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

import Home from './page';

const { accept, getMyBills, refresh, signIn, userId } = vi.hoisted(() => ({ accept: vi.fn(), getMyBills: vi.fn(), refresh: vi.fn(), signIn: vi.fn(), userId: vi.fn() }));
vi.mock('next/headers', () => ({ cookies: () => Promise.resolve(new Map()), headers: () => Promise.resolve({ get: accept }) }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh }) }));
vi.mock('@/actions/bill', () => ({ createBill: vi.fn(), getMyBills }));
vi.mock('@/lib/supabase', () => ({ sessionClient: () => Promise.resolve({}), userId }));
vi.mock('@/lib/signIn', () => ({ signIn }));
vi.stubGlobal('IntersectionObserver', class { observe() { /* always in sight */ } disconnect() { /* nothing to stop */ } });

beforeEach(() => {
  vi.resetAllMocks();
  signIn.mockResolvedValue({ ok: true, data: null });
});

it('offers a new bill on a first visit, with no list, and signs nobody in: bots open this page too', async () => {
  userId.mockResolvedValue(undefined);
  getMyBills.mockResolvedValue({ ok: true, data: [] });

  render(await Home());

  expect(signIn).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Dividir una cuenta' })).toBeInTheDocument();
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Aquí van a quedar tus cuentas' })).toBeInTheDocument();
});

it("lists the organizer's bills, each linking to its edit page, without signing in again", async () => {
  userId.mockResolvedValue('ana');
  getMyBills.mockResolvedValue({ ok: true, data: [{ bill_id: 'b1', name: 'Cumple', code: 'c1', created_at: '2026-12-26T12:00:00Z' }] });

  render(await Home());

  expect(screen.getByRole('link', { name: /Cumple/ })).toHaveAttribute('href', '/b/c1/edit');
  expect(screen.queryByText('Aquí van a quedar tus cuentas')).not.toBeInTheDocument();
  expect(signIn).not.toHaveBeenCalled();
});

it('says so when the bills could not be read, and still offers a new one', async () => {
  userId.mockResolvedValue('ana');
  getMyBills.mockResolvedValue({ ok: false, error: 'unexpected' });

  render(await Home());

  expect(screen.getByRole('alert')).toHaveTextContent("No pudimos cargar tus cuentas");
  expect(screen.queryByText('Aquí van a quedar tus cuentas')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Dividir una cuenta' })).toBeInTheDocument();
  screen.getByRole('button', { name: 'Reintentar' }).click();
  expect(refresh).toHaveBeenCalled();
});

it('shows the rest of the page and a skeleton of the list while the bills take long', async () => {
  userId.mockResolvedValue('ana');
  getMyBills.mockReturnValue(new Promise(() => { /* never */ }));

  render(await Home());

  expect(screen.getByRole('button', { name: 'Dividir una cuenta' })).toBeInTheDocument();
  expect(screen.getByText('Cargando')).toBeInTheDocument();
});

it('reads in English for a browser that asks for it, and names each language in its own', async () => {
  accept.mockReturnValue('en-US,en;q=0.9');
  getMyBills.mockResolvedValue({ ok: true, data: [{ bill_id: 'b1', name: 'Cumple', code: 'c1', created_at: '2026-12-26T12:00:00Z' }] });

  render(await Home());

  expect(screen.getByRole('heading', { name: 'Splitner' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Split a bill' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Cumple/ })).toHaveAttribute('href', '/b/c1/edit');
  expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('button', { name: 'Español' })).toHaveAttribute('aria-pressed', 'false');
});
