import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

import es from '@/dictionaries/es';

import SummaryView from './SummaryView';

import type { BillView } from '@/types/index';

// Next's own: the hook follows `history.replaceState`
vi.mock('next/navigation', async () => {
  const { useSyncExternalStore } = await import('react');
  const listeners = new Set<() => void>();
  const replace = window.history.replaceState.bind(window.history);
  window.history.replaceState = (...args) => { replace(...args); listeners.forEach((listener) => { listener(); }); };
  return {
    usePathname: () => '/b/c1',
    useRouter: () => ({ refresh: vi.fn() }),
    useSearchParams: () => new URLSearchParams(useSyncExternalStore((listener) => { listeners.add(listener); return () => listeners.delete(listener); }, () => window.location.search)),
  };
});
vi.mock('@/actions/language', () => ({ setLanguage: vi.fn() }));
const { setSettled } = vi.hoisted(() => ({ setSettled: vi.fn() }));
vi.mock('@/actions/participant', () => ({ setSettled }));

let seen: (entries: { isIntersecting: boolean }[]) => void;
vi.stubGlobal('IntersectionObserver', class {
  constructor(callback: typeof seen) { seen = callback; }
  observe() { /* the test says what is in sight */ }
  disconnect() { /* nothing to stop */ }
});

beforeEach(() => {
  window.history.replaceState(null, '', '/b/c1');
  setSettled.mockReset().mockResolvedValue({ ok: true, data: null });
});

const participants = ['Ana', 'Beto', 'Coti'].map((name) => ({ participant_id: name.toLowerCase(), name }));
/** Worked out by hand: 27.000 of items, 3.000 off the pizza, 10% tip of 2.700; 1.500 of the water is nobody's. */
const bill: BillView = {
  name: 'Cumpleaños de Coti',
  created_at: '2026-12-31T01:30:00Z',
  tip_percentage: 10,
  payer_id: 'beto',
  is_organizer: false,
  participants,
  items: [
    { item_id: 'pizza', name: 'Pizza', price: 15000, quantity: 1, discount_percentage: 20, assignee_ids: ['ana', 'beto', 'coti'] },
    { item_id: 'schop', name: 'Schop', price: 3500, quantity: 3, assignee_ids: ['ana', 'coti'], units: { ana: 2 } },
    { item_id: 'agua', name: 'Agua', price: 1500, quantity: 1, assignee_ids: [] },
  ],
};

const show = (changes: Partial<BillView> = {}) => render(<SummaryView bill={{ ...bill, ...changes }} code="c1" t={es} />);
const pick = (name: string) => { fireEvent.click(screen.getByRole('button', { name })); };
const bar = () => screen.getByRole('contentinfo');
const row = (name: string) => screen.getByText(name).closest('li')!;
const totals = () => screen.getAllByRole('term').map((term) => `${term.textContent} ${term.nextElementSibling!.textContent}`);

it('shows the bill as a receipt, with its date in Chile and who had each item', () => {
  show();
  expect(screen.getByRole('heading', { name: 'Cumpleaños de Coti' }).nextElementSibling).toHaveTextContent('30 de diciembre de 2026');
  expect(row('Pizza')).toHaveTextContent(/^1Pizza\$12\.000Todoscon 20% de descuento$/);
  expect(row('Schop')).toHaveTextContent(/^3Schop\$10\.500Ana ×2, Coti$/);
  expect(totals()).toEqual(['Consumo $24.000', 'Propina (10%)sobre el precio sin descuentos $2.700', 'Total $26.700']);
  expect(screen.getByText('Pagó Beto')).toBeInTheDocument();
});

it('asks for a name in the bar until somebody is picked', () => {
  show();
  expect(bar()).toHaveTextContent(/^Elige tu nombre para ver tu parte$/);
  expect(screen.getByRole('button', { name: 'Todos' })).toHaveAttribute('aria-pressed', 'true');
});

it('says how much the picked participant owes and to whom, and marks their items with their part', () => {
  show();
  pick('Ana');
  expect(bar()).toHaveTextContent(/^Ana le debe a Beto\$12\.200$/);
  expect(screen.getByRole('button', { name: 'Ana' })).toHaveAttribute('aria-pressed', 'true');
  expect(row('Pizza')).toHaveTextContent('1Pizza$4.000Todosde $12.000');
  expect(row('Pizza')).toHaveClass('bg-accent');
  expect(row('Schop')).toHaveTextContent('3Schop$7.000Ana ×2, Cotide $10.500');
  expect(row('Agua')).toHaveClass('text-muted-foreground');
  expect(row('Agua')).toHaveTextContent('$1.500');
  expect(totals()).toEqual(['Lo de Ana $11.000', 'Propina (10%)sobre el precio sin descuentos $1.200', 'Total $12.200']);
});

it('says how much the payer is still owed', () => {
  show();
  pick('Beto');
  expect(bar()).toHaveTextContent(/^A Beto le deben\$20\.550$/);
});

it('says the share without "le debe a" when nobody paid yet', () => {
  show({ payer_id: null });
  pick('Coti');
  expect(bar()).toHaveTextContent(/^La parte de Coti\$8\.350$/);
});

it('says when there is nothing to pay, or to be owed', () => {
  show({ items: [] });
  expect(screen.getByText('Todavía no hay ítems en esta cuenta.')).toBeInTheDocument();
  pick('Ana');
  expect(bar()).toHaveTextContent(/^Ana no tiene nada que pagar$/);
  pick('Beto');
  expect(bar()).toHaveTextContent(/^A Beto no le deben nada$/);
});

it('shows the picked part of the bill discount', () => {
  show({ discount_amount: 2400 });
  expect(totals()[1]).toBe('Descuento −$2.400');
  pick('Ana');
  expect(totals()).toEqual(['Lo de Ana $11.000', 'Descuento −$1.100', 'Propina (10%)sobre el precio sin descuentos $1.200', 'Total $11.100']);
});

it('warns that the totals are incomplete while an item is unassigned', () => {
  show();
  expect(screen.getByText('1 ítem por repartir. Faltan $1.650, propina incluida.')).toBeInTheDocument();
  expect(row('Agua')).toHaveTextContent('Sin asignar');
});

it('has no warning when every item is assigned', () => {
  show({ items: bill.items.slice(0, 2) });
  expect(screen.queryByText(/por repartir|sin asignar/i)).not.toBeInTheDocument();
});

it('has no chips when there are no participants, and the bar says so', () => {
  show({ participants: [], payer_id: null, items: bill.items.slice(2) });
  expect(screen.queryByRole('form', { name: 'Participantes' })).not.toBeInTheDocument();
  expect(bar()).toHaveTextContent(/^Todavía no hay nadie en esta cuenta$/);
});

it('shows the edit link only to the organizer', () => {
  const { unmount } = show();
  expect(screen.queryByRole('link', { name: 'Editar' })).not.toBeInTheDocument();
  unmount();
  show({ is_organizer: true });
  expect(screen.getByRole('link', { name: 'Editar' })).toHaveAttribute('href', '/b/c1/edit');
});

it('keeps the pick in the address by id, never by name, and forgets it with "Todos"', () => {
  show();
  pick('Ana');
  expect(window.location.search).toBe('?p=ana');
  pick('Todos');
  expect(window.location.href).toMatch(/\/b\/c1$/);
  expect(bar()).toHaveTextContent('Elige tu nombre');
});

it('opens with the pick of its address, and with nobody when they are gone', () => {
  window.history.replaceState(null, '', '/b/c1?p=ana');
  const { unmount } = show();
  expect(bar()).toHaveTextContent('Ana le debe a Beto');
  unmount();
  window.history.replaceState(null, '', '/b/c1?p=gone');
  show();
  expect(bar()).toHaveTextContent('Elige tu nombre');
});

it('works before its JavaScript arrives: each chip submits its id to the page', () => {
  show();
  const chip = screen.getByRole<HTMLButtonElement>('button', { name: 'Ana' });
  expect([chip.type, chip.name, chip.value, chip.form!.method]).toEqual(['submit', 'p', 'ana', 'get']);
});

it('enters the amount again on each change of participant', () => {
  show();
  pick('Ana');
  const amount = within(bar()).getByText('$12.200');
  pick('Coti');
  expect(amount).not.toBeInTheDocument();
  expect(within(bar()).getByText('$8.350')).toHaveClass('animate-in');
});

it('leads back to the names once they are out of sight', () => {
  const scrolled = vi.fn();
  Element.prototype.scrollIntoView = scrolled;
  show();
  act(() => { seen([{ isIntersecting: false }]); });
  expect(screen.getByRole('button', { name: 'Elige tu nombre' })).toBeInTheDocument();
  act(() => { seen([{ isIntersecting: true }]); });
  pick('Ana');
  expect(screen.queryByRole('button', { name: 'Elegir otro nombre: Ana' })).not.toBeInTheDocument();
  act(() => { seen([{ isIntersecting: false }]); });
  pick('Elegir otro nombre: Ana');
  expect(scrolled).toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Ana' })).toHaveFocus();
});

const payment = { payment_link: 'https://pagos.fintoc.com/beto', transfer_name: 'Beto Soto', transfer_rut: '12345678-5' };

it('gives whoever owes the payer\'s details and payment link, in the bar', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.assign(window.navigator, { clipboard: { writeText } });
  show({ payment });
  expect(within(bar()).queryByRole('button')).not.toBeInTheDocument();
  expect(within(bar()).queryByRole('link')).not.toBeInTheDocument();
  pick('Ana');
  fireEvent.click(within(bar()).getByRole('button', { name: 'Copiar datos' }));
  expect(writeText).toHaveBeenCalledWith('Nombre: Beto Soto\nRUT: 12.345.678-5');
  expect(await within(bar()).findByRole('button', { name: '¡Copiado!' })).toBeInTheDocument();
  expect(within(bar()).getByRole('link', { name: /pagos\.fintoc\.com/ })).toHaveAttribute('href', 'https://pagos.fintoc.com/beto');
  pick('Beto');
  expect(within(bar()).queryByRole('button')).not.toBeInTheDocument();
  expect(within(bar()).queryByRole('link')).not.toBeInTheDocument();
});

it('says who shared each one of an item separated by groups, and what is left of one', () => {
  show({ items: [
    { item_id: 'papas', name: 'Papas', price: 6000, quantity: 2, split: 'portions', assignee_ids: ['ana', 'beto', 'coti'], portions: { ana: [1], beto: [1], coti: [2] } },
    { item_id: 'tabla', name: 'Tabla', price: 6000, quantity: 2, split: 'portions', assignee_ids: ['ana'], portions: { ana: [2] } },
    { item_id: 'schop', name: 'Schop', price: 3500, quantity: 3, split: 'units', assignee_ids: ['ana', 'beto'], units: {} },
    { item_id: 'fries', name: 'Fries', price: 4000, quantity: 1, split: 'portions', assignee_ids: ['ana', 'beto'], portions: { ana: [1], beto: [3] } },
  ] });
  expect(row('Papas')).toHaveTextContent(/^2Papas\$12\.0001 de 2: Ana, Beto2 de 2: Coti$/);
  expect(row('Tabla')).toHaveTextContent(/^2Tabla\$12\.0001 de 2: Sin asignar2 de 2: Ana$/);
  expect(row('Schop')).toHaveTextContent(/^3Schop\$10\.500Ana, BetoQueda 1$/);
  // Its quantity was lowered: they count as on the edit screen
  expect(row('Fries')).toHaveTextContent(/^1Fries\$4\.0001 de 2: Ana2 de 2: Beto$/);
  pick('Coti');
  expect(row('Papas')).toHaveTextContent('$6.000');
  expect(row('Papas')).toHaveClass('bg-accent');
});

/** Ana's share is 12.200 and Coti's 8.350; Beto is the payer. */
const paidBack = (amounts: Record<string, number>) => participants.map((p) => ({ ...p, settled_amount: amounts[p.participant_id] ?? null }));

it('lets the organizer mark the picked participant as settled, and take it back', async () => {
  show({ is_organizer: true });
  expect(screen.queryByRole('switch')).not.toBeInTheDocument();
  pick('Ana');
  fireEvent.click(screen.getByRole('switch', { name: 'Marcar como pagado', checked: false }));
  expect(setSettled).toHaveBeenLastCalledWith('ana', 12200);
  expect(screen.getByRole('switch', { name: 'Pagado' })).toBeChecked();
  expect(bar()).toHaveTextContent(/^Pagado a Beto\$12\.200$/);
  expect(screen.getByRole('button', { name: 'Ana Pagado' })).toBeInTheDocument();
  await act(async () => { await Promise.resolve(); });
  fireEvent.click(screen.getByRole('switch'));
  expect(setSettled).toHaveBeenLastCalledWith('ana', null);
  expect(bar()).toHaveTextContent(/^Ana le debe a Beto\$12\.200$/);
  await act(async () => { await Promise.resolve(); });
});

/** How many of the header's mascots are in the air. */
const hopping = () => document.querySelectorAll('header [class*="animate-hop"]').length;
/** jsdom has no AnimationEvent, so React listens to the old name. */
const land = () => { fireEvent(document.querySelector('header img[src$="#bottle-only"]')!, new Event('webkitAnimationEnd', { bubbles: true })); };

it('makes the mascots hop once when somebody is marked as settled, not when it is taken back or already was', async () => {
  show({ is_organizer: true, participants: paidBack({ coti: 9000 }) });
  pick('Ana');
  expect(hopping()).toBe(0);

  await act(async () => { fireEvent.click(screen.getByRole('switch')); await Promise.resolve(); });
  expect(hopping()).toBe(2);
  land();
  expect(hopping()).toBe(0);

  await act(async () => { fireEvent.click(screen.getByRole('switch')); await Promise.resolve(); });
  expect(screen.getByRole('switch')).not.toBeChecked();
  expect(hopping()).toBe(0);
});

it('goes back and says so when it was not saved', async () => {
  setSettled.mockResolvedValueOnce({ ok: false, error: 'unexpected' });
  show({ is_organizer: true });
  pick('Ana');
  fireEvent.click(screen.getByRole('switch'));
  expect(await screen.findByRole('alert')).toHaveTextContent('No se guardó.');
  expect(screen.getByRole('switch')).not.toBeChecked();
  setSettled.mockRejectedValueOnce(new Error('offline'));
  fireEvent.click(screen.getByRole('switch'));
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  await waitFor(() => { expect(screen.getByRole('alert')).toBeInTheDocument(); });
  pick('Coti');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('has no switch for anybody else, for the payer, or with nothing to pay', () => {
  const { unmount } = show();
  pick('Ana');
  expect(screen.queryByRole('switch')).not.toBeInTheDocument();
  unmount();
  show({ is_organizer: true, items: bill.items.slice(2) });
  pick('Beto');
  expect(screen.queryByRole('switch')).not.toBeInTheDocument();
  pick('Ana');
  expect(screen.queryByRole('switch')).not.toBeInTheDocument();
});

it('shows everyone who has settled, and leaves them out of what the payer is still owed', () => {
  show({ participants: paidBack({ ana: 12200 }) });
  expect(screen.getByRole('button', { name: 'Ana Pagado' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Coti' })).toBeInTheDocument();
  pick('Beto');
  expect(bar()).toHaveTextContent(/^A Beto le deben\$8\.350$/);
});

it('says when everyone has paid the payer back', () => {
  show({ participants: paidBack({ ana: 12200, coti: 8350 }) });
  pick('Beto');
  expect(bar()).toHaveTextContent(/^Ya le pagaron todo a Beto$/);
});

it('asks only for the difference when the bill grew after somebody settled', () => {
  show({ is_organizer: true, participants: paidBack({ ana: 10000 }) });
  pick('Ana');
  expect(bar()).toHaveTextContent(/^Ana le debe a Beto\$2\.200$/);
  expect(totals().slice(-3)).toEqual(['Total $12.200', 'Ya pagó −$10.000', 'Falta $2.200']);
  fireEvent.click(screen.getByRole('switch', { name: 'Marcar como pagado' }));
  expect(setSettled).toHaveBeenLastCalledWith('ana', 12200);
  pick('Beto');
  expect(bar()).toHaveTextContent(/^A Beto le deben\$8\.350$/);
});

it('puts the payment details away for whoever has settled, and keeps them for a difference', () => {
  show({ payment, participants: paidBack({ ana: 12200, coti: 8000 }) });
  pick('Ana Pagado');
  expect(within(bar()).queryByRole('button')).not.toBeInTheDocument();
  expect(within(bar()).queryByRole('link')).not.toBeInTheDocument();
  pick('Coti');
  expect(bar()).toHaveTextContent('$350');
  expect(within(bar()).getByRole('button', { name: 'Copiar datos' })).toBeInTheDocument();
});

it('says when somebody paid more than the bill asks for now', () => {
  show({ participants: paidBack({ ana: 15000 }) });
  pick('Ana Pagado');
  expect(bar()).toHaveTextContent(/^Pagado a Beto\$15\.000$/);
  expect(totals().slice(-3)).toEqual(['Total $12.200', 'Ya pagó −$15.000', 'Pagó de más $2.800']);
});

it('ignores the mark of whoever is the payer now', () => {
  show({ is_organizer: true, participants: paidBack({ beto: 4500 }) });
  pick('Beto');
  expect(bar()).toHaveTextContent(/^A Beto le deben\$20\.550$/);
  expect(totals().at(-1)).toBe('Total $4.500');
});
