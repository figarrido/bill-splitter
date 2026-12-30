import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

import CreateBillForm from './CreateBillForm';

const { createBill, push, signIn } = vi.hoisted(() => ({ createBill: vi.fn(), push: vi.fn(), signIn: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/actions/bill', () => ({ createBill }));
vi.mock('@/lib/signIn', () => ({ signIn }));

beforeEach(() => {
  vi.clearAllMocks();
  createBill.mockResolvedValue({ ok: true, data: { share_token: 't1' } });
});

function submit() {
  fireEvent.change(screen.getByLabelText('Bill name'), { target: { value: 'Cumple' } });
  fireEvent.click(screen.getByRole('button', { name: 'Create Bill' }));
}

it('waits for the session before it creates the bill', async () => {
  let started = (_: unknown) => { /* set below */ };
  signIn.mockReturnValue(new Promise((resolve) => { started = resolve; }));
  render(<CreateBillForm signedIn={false} />);

  submit();
  expect(createBill).not.toHaveBeenCalled();

  started({ ok: true, data: null });
  await waitFor(() => { expect(push).toHaveBeenCalledWith('/bills/t1/edit'); });
});

it('creates nothing when the session could not start, says why, and can be tried again', async () => {
  signIn.mockResolvedValue({ ok: false, error: 'No session' });
  render(<CreateBillForm signedIn={false} />);

  submit();

  expect(await screen.findByText('No session')).toBeInTheDocument();
  expect(createBill).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Create Bill' })).toBeEnabled();
});
