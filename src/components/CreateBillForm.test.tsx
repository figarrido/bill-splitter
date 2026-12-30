import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

import es from '@/dictionaries/es';

import CreateBillForm from './CreateBillForm';
import Loading from './Loading';

const { createBill, push, signIn } = vi.hoisted(() => ({ createBill: vi.fn(), push: vi.fn(), signIn: vi.fn() }));
vi.mock('next/navigation', () => ({ usePathname: () => '/', useRouter: () => ({ push }) }));
vi.mock('@/actions/bill', () => ({ createBill }));
vi.mock('@/lib/signIn', () => ({ signIn }));

beforeEach(() => {
  vi.clearAllMocks();
  createBill.mockResolvedValue({ ok: true, data: { code: 'c1' } });
});

function submit() {
  fireEvent.change(screen.getByLabelText('Nombre de la cuenta'), { target: { value: 'Cumple' } });
  fireEvent.click(screen.getByRole('button', { name: 'Dividir una cuenta' }));
}

it('waits for the session before it creates the bill', async () => {
  let started = (_: unknown) => { /* set below */ };
  signIn.mockReturnValue(new Promise((resolve) => { started = resolve; }));
  render(<CreateBillForm errors={es.errors} signedIn={false} t={es.createBill} />);

  submit();
  expect(createBill).not.toHaveBeenCalled();

  started({ ok: true, data: null });
  await waitFor(() => { expect(push).toHaveBeenCalledWith('/b/c1/edit'); });
});

it('creates nothing when the session could not start, says why, and can be tried again', async () => {
  signIn.mockResolvedValue({ ok: false, error: 'noSession' });
  render(<CreateBillForm errors={es.errors} signedIn={false} t={es.createBill} />);

  submit();

  expect(await screen.findByText(es.errors.noSession)).toBeInTheDocument();
  expect(createBill).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Dividir una cuenta' })).toBeEnabled();
});

it('asks the person to answer the check only while it waits for them', async () => {
  let finish = (_: unknown) => { /* set below */ };
  signIn.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
  render(<CreateBillForm errors={es.errors} signedIn={false} t={es.createBill} />);
  submit();
  expect(screen.getByRole('status')).toBeEmptyDOMElement();

  const [box, onWaiting] = signIn.mock.lastCall as [HTMLElement, (waiting: boolean) => void];
  expect(box).toBeInTheDocument();
  act(() => { onWaiting(true); });
  expect(screen.getByRole('status')).toHaveTextContent('verificación de seguridad');

  finish({ ok: false, error: 'checkFailed' });
  expect(await screen.findByText(es.errors.checkFailed)).toBeInTheDocument();
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
});

it('points to the field when it has no name, and lets it be fixed', () => {
  render(<CreateBillForm signedIn errors={es.errors} t={es.createBill} />);

  fireEvent.click(screen.getByRole('button', { name: 'Dividir una cuenta' }));

  const field = screen.getByLabelText('Nombre de la cuenta');
  expect(field).toBeInvalid();
  expect(field).toHaveAccessibleDescription(es.errors.emptyBillName);
  expect(createBill).not.toHaveBeenCalled();
});

it('covers a wait of over a second with the glass, but never the check a person has to answer', async () => {
  vi.useFakeTimers();
  let finish = (_: unknown) => { /* set below */ };
  signIn.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
  render(<Loading t={es.loading}><CreateBillForm errors={es.errors} signedIn={false} t={es.createBill} /></Loading>);
  const foam = () => document.querySelector('[data-foam]');
  const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

  submit();
  await pass(900);
  expect(foam()).toBeNull();
  await pass(100);
  expect(foam()).toHaveAttribute('data-foam', 'glass');

  const [, onWaiting] = signIn.mock.lastCall as [HTMLElement, (waiting: boolean) => void];
  act(() => { onWaiting(true); });
  await pass(600);
  await pass(5000);
  expect(foam()).toBeNull();

  finish({ ok: true, data: null });
  await pass(0);
  expect(push).toHaveBeenCalledWith('/b/c1/edit');
  // Until the edit page is there
  await pass(1000);
  expect(foam()).toHaveAttribute('data-foam', 'glass');
  await pass(5000);
  expect(foam()).not.toHaveClass('foam-leaving');
  vi.useRealTimers();
});
