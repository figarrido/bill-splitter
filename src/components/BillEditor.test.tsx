import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

import es from '@/dictionaries/es';

import BillEditor from './BillEditor';

import type { EditedParticipant } from '@/lib/billStore';
import type { Assignment, Bill, ViewItem } from '@/types/index';

const actions = vi.hoisted(() => ({
  updateBillName: vi.fn(),
  updateBillTip: vi.fn(),
  updateBillPayer: vi.fn(),
  updateBillDiscount: vi.fn(),
  deleteBill: vi.fn(),
  addItem: vi.fn(),
  updateItem: vi.fn(),
  deleteItem: vi.fn(),
  addParticipant: vi.fn(),
  deleteParticipant: vi.fn(),
  setAssignees: vi.fn(),
  updatePaymentDetails: vi.fn(),
}));
vi.mock('@/actions/bill', () => actions);
vi.mock('@/actions/item', () => actions);
vi.mock('@/actions/participant', () => actions);
const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

// Its own bill for each test: what one leaves unsaved is kept for when it is opened again
let bill: Bill;

beforeEach(() => {
  bill = { bill_id: crypto.randomUUID(), code: 'x7Kq9mP2wR4t', name: 'Cumple', tip_percentage: 10 } as Bill;
  vi.stubGlobal('scrollTo', vi.fn());
  router.refresh.mockReset();
  for (const action of Object.values(actions)) {
    action.mockReset().mockResolvedValue({ ok: true, data: null });
  }
});

const people = ['Ana', 'Benja'].map((name) => ({ participant_id: name.toLowerCase(), name, bill_id: 'b1', created_at: '', settled_amount: null }));
const schop: ViewItem = { item_id: 'schop', name: 'Schop', price: 3500, quantity: 1, assignee_ids: [] };

const edit = (items: ViewItem[] = [], participants: EditedParticipant[] = people) =>
  render(<BillEditor bill={bill} items={items} participants={participants} t={es} />);
const focused = () => document.activeElement as HTMLInputElement;
/** Types in the field in use, as a keyboard does. */
const type = (text: string) => { fireEvent.change(focused(), { target: { value: text } }); };
const enter = (options = {}) => { fireEvent.keyDown(focused(), { key: 'Enter', ...options }); };
const participantField = () => screen.getByLabelText('Participantes');
/** The fields with a label, in order: the last one is the row for the next item. */
const last = (label: string) => screen.getAllByLabelText(label).at(-1)!;

it('goes with Enter from the participants to the items and to the tip, and back with Shift', () => {
  edit([schop], []);
  participantField().focus();
  type('Ana');
  enter();
  expect(participantField()).toHaveFocus();
  expect(participantField()).toHaveValue('');
  expect(screen.getByRole('button', { name: 'Quitar a Ana' })).toBeInTheDocument();

  enter();
  expect(focused()).toHaveValue('Schop');
  enter();
  expect(focused()).toHaveValue('3500');
  enter();
  expect(focused()).toBe(last('Ítem'));
  type('Papas');
  enter();
  type('6000');
  enter();
  expect(focused()).toBe(last('Ítem'));
  expect(focused()).toHaveValue('');
  enter({ shiftKey: true });
  expect(focused()).toHaveValue('6000');
  enter();
  enter();
  expect(focused()).toBe(screen.getByLabelText('Propina'));
  enter();
  expect(document.body).toHaveFocus();
});

it('does the same with the bar over the keyboard, without taking the focus', () => {
  edit([schop]);
  screen.getByDisplayValue('Schop').focus();
  const bar = within(screen.getByRole('toolbar', { hidden: true }));
  const next = bar.getByRole('button', { name: 'Siguiente', hidden: true });
  // False: somebody prevented what a press does, which is to take the focus
  expect(fireEvent.mouseDown(next)).toBe(false);
  fireEvent.click(next);
  expect(focused()).toHaveValue('3500');
  fireEvent.click(bar.getByRole('button', { name: 'Anterior', hidden: true }));
  expect(focused()).toHaveValue('Schop');
});

it('never waits for the server to go on, and shows a failed save on its own field', async () => {
  let answer: (result: unknown) => void = () => undefined;
  actions.updateItem.mockReturnValueOnce(new Promise((resolve) => { answer = resolve; }));
  edit([schop]);
  screen.getByDisplayValue('3.500').focus();
  type('4000');
  enter();
  expect(focused()).toBe(last('Ítem'));
  type('Papas');

  await act(async () => { answer({ ok: false, error: 'unexpected' }); await Promise.resolve(); });
  const price = await screen.findByDisplayValue('4.000');
  await waitFor(() => { expect(price).toBeInvalid(); });
  expect(price).toHaveAccessibleDescription(es.errors.notSaved);
  expect(screen.getByDisplayValue('Schop')).toBeValid();
  expect(focused()).toHaveValue('Papas');

  fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
  await waitFor(() => { expect(price).toBeValid(); });
  expect(actions.updateItem).toHaveBeenLastCalledWith('schop', { price: 4000 });
});

it('takes only digits, and groups them once the field is left', () => {
  edit([schop]);
  const price = screen.getByDisplayValue('3.500');
  expect(price).toHaveAttribute('inputmode', 'numeric');
  act(() => { price.focus(); });
  expect(price).toHaveValue('3500');
  type('$4.500');
  expect(price).toHaveValue('4500');
  enter();
  expect(price).toHaveValue('4.500');
});

it('says what a new item lacks and keeps what was typed', () => {
  edit();
  last('Ítem').focus();
  type('Papas');
  enter();
  enter();
  expect(focused()).toBe(last('Precio'));
  expect(focused()).toHaveAccessibleDescription(es.errors.emptyPrice);
  expect(last('Ítem')).toHaveValue('Papas');
  expect(actions.addItem).not.toHaveBeenCalled();
});

it('adds the item when its row is left with a tap or with Tab', async () => {
  edit();
  last('Ítem').focus();
  type('Papas');
  enter();
  type('6000');
  act(() => { focused().blur(); });
  expect(screen.getByDisplayValue('Papas')).toBeInTheDocument();

  last('Ítem').focus();
  type('Agua');
  enter();
  type('1000');
  fireEvent.keyDown(focused(), { key: 'Tab' });
  expect(focused()).toBe(last('Ítem'));
  await waitFor(() => { expect(actions.addItem).toHaveBeenCalledTimes(2); });
});

it('keeps a wrong text in its field and saves nothing', () => {
  edit([schop]);
  const name = screen.getByDisplayValue('Schop');
  name.focus();
  type(' ');
  enter();
  expect(name).toBeInvalid();
  expect(name).toHaveAccessibleDescription(es.errors.emptyItemName);
  expect(actions.updateItem).not.toHaveBeenCalled();

  screen.getByLabelText('Propina').focus();
  type('150');
  enter();
  expect(screen.getByLabelText('Propina')).toHaveAccessibleDescription(es.errors.invalidTip);
  expect(actions.updateBillTip).not.toHaveBeenCalled();
});

it('changes the quantity and deletes from under the item, and says when a repeated item was counted', () => {
  edit([schop]);
  fireEvent.click(screen.getByRole('button', { name: 'Cantidad: 1. Cambiar, poner descuento o borrar Schop' }));
  fireEvent.click(screen.getByRole('button', { name: 'Aumentar la cantidad' }));
  expect(screen.getByLabelText('Cant.')).toHaveValue('2');
  last('Ítem').focus();
  type('schop');
  enter();
  type('3500');
  enter();
  expect(screen.getByRole('status')).toHaveTextContent('Schop ya estaba: ahora son 3.');
  fireEvent.click(screen.getByRole('button', { name: 'Borrar ítem' }));
  expect(screen.queryByDisplayValue('Schop')).not.toBeInTheDocument();
});

it('takes a discount in % or in pesos under the item, and shows it once the item is closed', async () => {
  edit([{ ...schop, quantity: 2 }]);
  const options = screen.getByRole('button', { name: 'Cantidad: 2. Cambiar, poner descuento o borrar Schop' });
  expect(screen.queryByLabelText('Descuento')).not.toBeInTheDocument();
  fireEvent.click(options);
  // After the price comes the quantity, then the discount, then the next item
  screen.getByLabelText('Cant.').focus();
  enter();
  const field = screen.getByLabelText('Descuento');
  expect(field).toHaveFocus();
  expect(field).toHaveAttribute('inputmode', 'numeric');
  type('20');
  enter();
  expect(focused()).toBe(last('Ítem'));
  expect(screen.getByText('Descuento 20%: −$1.400')).toBeInTheDocument();
  await waitFor(() => { expect(actions.updateItem).toHaveBeenLastCalledWith('schop', { discount_percentage: 20, discount_amount: null }); });

  // An amount typed as a percentage stays when it turns into pesos
  field.focus();
  type('1000');
  enter();
  expect(field).toHaveAccessibleDescription(es.errors.invalidDiscount);
  const pesos = screen.getByRole('button', { name: 'Descuento en pesos' });
  expect(fireEvent.mouseDown(pesos)).toBe(false);
  fireEvent.click(pesos);
  expect(screen.getByLabelText('Descuento')).toBe(field);
  expect(field).toHaveFocus();
  expect(field).toHaveValue('1000');
  expect(field).toBeValid();
  enter();
  await waitFor(() => { expect(actions.updateItem).toHaveBeenLastCalledWith('schop', { discount_percentage: null, discount_amount: 1000 }); });
  fireEvent.click(options);
  expect(screen.getByText('Descuento: −$1.000')).toBeInTheDocument();
  // 7.000 + 700 of tip - 1.000
  expect(screen.getByText('$6.700')).toBeInTheDocument();

  fireEvent.click(options);
  screen.getByLabelText('Descuento').focus();
  type('');
  enter();
  expect(screen.queryByText(/−\$/)).not.toBeInTheDocument();
});

it('takes a discount for the whole bill, with a cap when it is a percentage', async () => {
  edit([{ ...schop, price: 50000, assignee_ids: ['ana'] }]);
  expect(screen.queryByLabelText('Descuento')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Agregar descuento' }));
  expect(focused()).toBe(screen.getByLabelText('Descuento'));
  expect(screen.queryByLabelText('Tope (opcional)')).not.toBeInTheDocument();
  type('30');
  enter();
  expect(focused()).toBe(screen.getByLabelText('Tope (opcional)'));
  expect(screen.getByText('−$15.000')).toBeInTheDocument();
  type('10000');
  enter();
  expect(document.body).toHaveFocus();
  expect(screen.getByText('−$10.000')).toBeInTheDocument();
  // 50.000 + 5.000 of tip - 10.000
  expect(screen.getByText('$45.000')).toBeInTheDocument();
  await waitFor(() => { expect(actions.updateBillDiscount).toHaveBeenLastCalledWith(bill.bill_id, expect.objectContaining({ discount_cap: 10000 })); });

  // Emptied, nothing is left of it, and the field stays while the page is open
  screen.getByLabelText('Descuento').focus();
  type('');
  enter();
  await waitFor(() => { expect(actions.updateBillDiscount).toHaveBeenLastCalledWith(bill.bill_id, { discount_percentage: null, discount_cap: null }); });
  expect(screen.queryByLabelText('Tope (opcional)')).not.toBeInTheDocument();
  expect(screen.getByLabelText('Descuento')).toBeInTheDocument();
});

it('shows the discount a bill already has', () => {
  Object.assign(bill, { discount_percentage: null, discount_amount: 5000, discount_cap: null });
  edit([schop]);
  expect(screen.getByLabelText('Descuento')).toHaveValue('5.000');
  expect(screen.getByRole('button', { name: 'Descuento en pesos', pressed: true })).toBeInTheDocument();
});

it('picks who paid, and clears it, only for whoever asks', async () => {
  edit([schop], []);
  expect(screen.queryByRole('button', { name: '¿Quién pagó?' })).not.toBeInTheDocument();
  participantField().focus();
  type('Ana');
  enter();
  type('Benja');
  enter();
  const question = screen.getByRole('button', { name: '¿Quién pagó?', expanded: false });
  expect(screen.queryByRole('button', { name: 'Benja' })).not.toBeInTheDocument();
  fireEvent.click(question);
  expect(screen.getByRole('button', { name: 'Nadie todavía', pressed: true })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Benja', pressed: false }));
  const answer = screen.getByRole('button', { name: 'Pagó Benja', expanded: false });
  expect(answer).toHaveFocus();
  await waitFor(() => { expect(actions.addParticipant).toHaveBeenCalledTimes(2); });
  const benja: unknown = actions.addParticipant.mock.calls[1][2];
  await waitFor(() => { expect(actions.updateBillPayer).toHaveBeenLastCalledWith(bill.bill_id, benja); });

  fireEvent.click(answer);
  fireEvent.click(screen.getByRole('button', { name: 'Nadie todavía' }));
  expect(screen.getByRole('button', { name: '¿Quién pagó?' })).toBeInTheDocument();
  await waitFor(() => { expect(actions.updateBillPayer).toHaveBeenLastCalledWith(bill.bill_id, null); });
});

/** The line an amount is in. */
const line = (amount: string) => screen.getByText(amount).closest('p');
const saved = (assignment: Partial<Assignment>) => waitFor(() => {
  expect(actions.setAssignees).toHaveBeenLastCalledWith('schop', { split: 'equal', assignee_ids: [], units: {}, portions: {}, ...assignment });
});
const tap = (name: string | RegExp) => { fireEvent.click(screen.getByRole('button', { name })); };
/** Opens "Quién pidió qué" and gives what there is of the Schop. */
function assign(item: Partial<ViewItem>) {
  edit([{ ...schop, ...item }]);
  tap('Repartir');
}

it('assigns with one tap per participant, and warns until every item has somebody', async () => {
  edit([schop]);
  // 3.500 and 350 of tip
  expect(screen.getByText('1 ítem por repartir. Faltan $3.850, propina incluida.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Repartir' }));
  const picker = within(screen.getByRole('group', { name: 'Schop' }));
  fireEvent.click(picker.getByRole('button', { name: 'Ana' }));
  fireEvent.click(picker.getByRole('button', { name: 'Benja' }));
  expect(picker.getByRole('button', { name: 'Ana', pressed: true })).toBeInTheDocument();
  expect(line('$1.750')).toHaveTextContent('Entre 2: $1.750 cada uno');
  expect(screen.queryByText(/sin asignar|por repartir/i)).not.toBeInTheDocument();
  // One can't be split any other way
  expect(screen.queryByRole('button', { name: /^(Partes iguales|Separar)/ })).not.toBeInTheDocument();
  await saved({ assignee_ids: ['ana', 'benja'] });
  expect(screen.getByRole('button', { name: 'Copiar link' })).toBeInTheDocument();
});

it('gives each their own, never more than there are, and says what is left', async () => {
  assign({ quantity: 3, assignee_ids: ['ana', 'benja'] });
  expect(line('$5.250')).toHaveTextContent('Entre 2: $5.250 cada uno');
  tap('Cada uno lo suyo');
  const ana = () => screen.getByRole('group', { name: /^Ana: / });
  expect(ana()).toHaveAccessibleName('Ana: 1');
  expect(ana()).toHaveTextContent('$3.500');
  expect(screen.getByRole('status')).toHaveTextContent('Queda 1 · $3.500');
  expect(screen.getByText('1 ítem por repartir. Faltan $3.850, propina incluida.')).toBeInTheDocument();
  await saved({ split: 'units', assignee_ids: ['ana', 'benja'] });

  const plus = screen.getByRole('button', { name: 'Sumarle a Ana, tiene 1' });
  plus.focus();
  fireEvent.click(plus);
  expect(ana()).toHaveAccessibleName('Ana: 2');
  expect(ana()).toHaveTextContent('$7.000');
  expect(screen.getByRole('status')).toHaveTextContent('Todo repartido');
  expect(screen.queryByText(/por repartir/)).not.toBeInTheDocument();
  await saved({ split: 'units', assignee_ids: ['ana', 'benja'], units: { ana: 2 } });

  // The last one is given: every plus is off, and keeps the focus
  expect(plus).toHaveFocus();
  expect(plus).toHaveAttribute('aria-disabled', 'true');
  fireEvent.click(plus);
  tap('Sumarle a Benja, tiene 1');
  expect(ana()).toHaveAccessibleName('Ana: 2');
  expect(screen.getByRole('group', { name: 'Benja: 1' })).toBeInTheDocument();

  // One less than one is none, and the focus stays with them
  tap('Quitar a Benja');
  expect(screen.getByRole('button', { name: 'Sumarle a Benja, tiene 0' })).toHaveFocus();
  await saved({ split: 'units', assignee_ids: ['ana'], units: { ana: 2 } });
});

it('loses nothing by looking at another way, and carries on from what was changed', async () => {
  assign({ quantity: 3, split: 'units', assignee_ids: ['ana', 'benja'], units: { ana: 2 } });
  tap('Partes iguales');
  await saved({ assignee_ids: ['ana', 'benja'] });
  tap('Cada uno lo suyo');
  expect(screen.getByRole('group', { name: 'Ana: 2' })).toBeInTheDocument();
  tap('Partes iguales');
  tap('Benja');
  tap('Cada uno lo suyo');
  expect(screen.getByRole('group', { name: 'Ana: 1' })).toBeInTheDocument();
  expect(screen.getByRole('group', { name: 'Benja: 0' })).toBeInTheDocument();
  await saved({ split: 'units', assignee_ids: ['ana'] });
});

it('separates an item that groups shared, each portion with its own people, and puts it back together', async () => {
  assign({ quantity: 2, price: 6000 });
  tap(/^Separar por grupos/);
  const portion = (n: number) => within(screen.getByRole('group', { name: `Schop, ${n} de 2` }));
  fireEvent.click(portion(1).getByRole('button', { name: 'Ana' }));
  expect(screen.getByText('Sin asignar')).toBeInTheDocument();
  expect(screen.getByText('1 ítem por repartir. Faltan $6.600, propina incluida.')).toBeInTheDocument();
  fireEvent.click(portion(2).getByRole('button', { name: 'Ana' }));
  fireEvent.click(portion(2).getByRole('button', { name: 'Benja' }));
  expect(line('$3.000')).toHaveTextContent('Entre 2: $3.000 cada uno');
  expect(screen.queryByText(/sin asignar|por repartir/i)).not.toBeInTheDocument();
  await saved({ split: 'portions', assignee_ids: ['ana', 'benja'], portions: { ana: [1, 2], benja: [2] } });
  tap(/^Volver a juntar/);
  // As it was before separating it
  tap(/^Separar por grupos/);
  expect(portion(2).getByRole('button', { name: 'Benja', pressed: true })).toBeInTheDocument();
});

it('says when the quantity no longer adds up, on both moments, until it is corrected', async () => {
  edit([{ ...schop, quantity: 3, split: 'units', assignee_ids: ['ana', 'benja'], units: { ana: 2 } }]);
  tap(/^Cantidad: 3/);
  tap('Disminuir la cantidad');
  expect(screen.getByText('Van 3 de 2: sobra 1. Arréglalo en «Quién pidió qué».')).toBeInTheDocument();
  tap('Repartir');
  expect(screen.getByRole('status')).toHaveTextContent('Van 3 de 2: sobra 1.');
  // 7.000 between 3
  expect(screen.getByRole('group', { name: 'Ana: 2' })).toHaveTextContent('$4.667');
  expect(actions.setAssignees).not.toHaveBeenCalled();
  tap('Restarle a Ana, tiene 2');
  expect(screen.getByRole('status')).toHaveTextContent('Todo repartido');
  await saved({ split: 'units', assignee_ids: ['ana', 'benja'] });
});

it('keeps in its place a portion that was one too many', () => {
  assign({ quantity: 1, split: 'portions', assignee_ids: ['ana', 'benja'], portions: { ana: [1], benja: [2] } });
  expect(screen.getByText('Van 2 de 1: sobra 1.')).toBeInTheDocument();
  fireEvent.click(within(screen.getByRole('group', { name: 'Schop, 1 de 2' })).getByRole('button', { name: 'Ana' }));
  expect(screen.getByRole('status')).toHaveTextContent('Todo repartido');
  const spare = within(screen.getByRole('group', { name: 'Schop, Sobraba' })).getByRole('button', { name: 'Ana' });
  fireEvent.click(spare);
  expect(spare).toHaveAttribute('aria-pressed', 'false');
  expect(within(screen.getByRole('group', { name: 'Schop, 1 de 1' })).getByRole('button', { name: 'Benja', pressed: true })).toBeInTheDocument();
});

it('leads to the participants when there is nobody to assign to', () => {
  edit([schop], []);
  fireEvent.click(screen.getByRole('button', { name: 'Repartir' }));
  fireEvent.click(screen.getByRole('button', { name: 'Agregar participantes' }));
  expect(participantField()).toHaveFocus();
});

it('refuses a participant whose name is taken and keeps it in the field', () => {
  edit();
  participantField().focus();
  type('Ana');
  enter();
  expect(participantField()).toHaveValue('Ana');
  expect(participantField()).toHaveAccessibleDescription(es.errors.participantExists);
});

it('renames the bill, and Escape leaves it as it was', async () => {
  edit();
  fireEvent.click(screen.getByRole('button', { name: 'Cumple' }));
  expect(screen.getByLabelText('Nombre de la cuenta')).toHaveFocus();
  type('Otro');
  fireEvent.keyDown(focused(), { key: 'Escape' });
  fireEvent.click(screen.getByRole('button', { name: 'Cumple' }));
  type('Asado');
  enter();
  expect(participantField()).toHaveFocus();
  expect(screen.getByRole('heading', { name: 'Asado' })).toBeInTheDocument();
  await waitFor(() => { expect(actions.updateBillName).toHaveBeenCalledWith(bill.bill_id, 'Asado'); });
  expect(actions.updateBillName).toHaveBeenCalledTimes(1);
});

it('still has what could not be saved after leaving and coming back', async () => {
  const { unmount } = edit([schop]);
  actions.updateItem.mockRejectedValueOnce(new Error('Failed to fetch'));
  screen.getByDisplayValue('Schop').focus();
  type('Schop grande');
  enter();
  unmount();
  await waitFor(() => { expect(router.refresh).toHaveBeenCalled(); });

  edit([schop]);
  const name = screen.getByDisplayValue('Schop grande');
  expect(name).toBeInvalid();
  fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
  await waitFor(() => { expect(actions.updateItem).toHaveBeenCalledTimes(2); });
  expect(name).toBeValid();
});

it('reads the page again when it is left after a change, once everything is saved', async () => {
  const { unmount } = edit([schop]);
  screen.getByDisplayValue('Schop').focus();
  type('Schop grande');
  enter();
  unmount();
  await waitFor(() => { expect(router.refresh).toHaveBeenCalled(); });
  expect(actions.updateItem).toHaveBeenCalledWith('schop', { name: 'Schop grande' });
});

it('gives each participant a new field, which is what turns capitals on in an iPhone, and never leaves the page without one in use', () => {
  edit([], []);
  const first = participantField();
  first.focus();
  type('Ana');
  const lost = vi.fn();
  document.addEventListener('focusout', (e) => { if (!e.relatedTarget) { lost(); } });
  enter();

  expect(participantField()).not.toBe(first);
  expect(participantField()).toHaveFocus();
  expect(participantField()).toHaveAttribute('autocapitalize', 'words');
  expect(first).not.toBeInTheDocument();
  expect(lost).not.toHaveBeenCalled();

  type('pablo');
  enter();
  expect(screen.getByRole('button', { name: 'Quitar a Pablo' })).toBeInTheDocument();
});

const details = () => screen.getByRole('button', { name: /datos para transferir/i });
const payer = (id: string) => { bill.payer_id = id; };

it('asks how to pay the payer back only when somebody opens it, and Enter goes through all of it', async () => {
  edit([schop]);
  expect(screen.queryByRole('button', { name: /datos para transferir/i })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: '¿Quién pagó?' }));
  fireEvent.click(screen.getByRole('button', { name: 'Ana' }));
  // Closed, it is not in the way: Enter goes on to the items
  participantField().focus();
  enter();
  expect(focused()).toHaveValue('Schop');

  fireEvent.click(details());
  expect(focused()).toBe(screen.getByLabelText('Nombre y apellido'));
  type('Ana Soto');
  enter();
  type('123456785');
  enter();
  expect(screen.getByLabelText('RUT')).toHaveValue('12.345.678-5');
  expect(focused()).toBe(screen.getByLabelText('Banco'));
  type('BancoEstado');
  enter();
  expect(focused()).toBe(screen.getByLabelText('Tipo de cuenta'));
  type('rut');
  enter();
  // The number of a Cuenta RUT is the RUT
  expect(focused()).toBe(screen.getByLabelText('Número de cuenta'));
  expect(focused()).toHaveValue('12345678');
  type('00-99');
  enter();
  type('ana@example.com');
  enter();
  type('https://fintoc.com/ana');
  enter();
  expect(focused()).toHaveValue('Schop');
  await waitFor(() => {
    expect(Object.assign({}, ...actions.updatePaymentDetails.mock.calls.map(([, patch]) => patch as object))).toEqual({
      transfer_name: 'Ana Soto', transfer_rut: '12345678-5', transfer_bank: 'BancoEstado', transfer_account_type: 'rut',
      transfer_account_number: '0099', transfer_email: 'ana@example.com', payment_link: 'https://fintoc.com/ana',
    });
  });
});

it('says what is wrong under its field, saves nothing of it, and does not close over it', () => {
  payer('ana');
  edit();
  fireEvent.click(details());
  screen.getByLabelText('RUT').focus();
  type('12345678-4');
  // An iPhone leaves the focus in the field when a button is tapped
  fireEvent.click(details());
  expect(screen.getByLabelText('RUT')).toBeVisible();
  expect(screen.getByLabelText('RUT')).toHaveAccessibleDescription(es.errors.invalidRut);
  screen.getByLabelText('Link de pago').focus();
  type('http://fintoc.com');
  enter();
  expect(screen.getByLabelText('Link de pago')).toHaveAccessibleDescription(es.errors.invalidLink);
  expect(actions.updatePaymentDetails).not.toHaveBeenCalled();
});

it('takes a bank that is not in the list', async () => {
  payer('ana');
  edit([], [{ ...people[0], transfer_bank: 'Banco del Barrio' }]);
  fireEvent.click(details());
  expect(screen.getByLabelText('Banco')).toHaveDisplayValue('Otro banco');
  expect(screen.getByLabelText('Nombre del banco')).toHaveValue('Banco del Barrio');
  fireEvent.change(screen.getByLabelText('Banco'), { target: { value: 'BCI' } });
  expect(screen.queryByLabelText('Nombre del banco')).not.toBeInTheDocument();
  await waitFor(() => { expect(actions.updatePaymentDetails).toHaveBeenLastCalledWith('ana', { transfer_bank: 'BCI' }); });
  fireEvent.change(screen.getByLabelText('Banco'), { target: { value: 'other' } });
  screen.getByLabelText('Nombre del banco').focus();
  type('Caja Vecina');
  enter();
  await waitFor(() => { expect(actions.updatePaymentDetails).toHaveBeenLastCalledWith('ana', { transfer_bank: 'Caja Vecina' }); });
});

it('saves what the browser fills in a field that is not in use', async () => {
  payer('ana');
  edit();
  fireEvent.click(details());
  fireEvent.change(screen.getByLabelText('Correo'), { target: { value: 'ana@example.com' } });
  await waitFor(() => { expect(actions.updatePaymentDetails).toHaveBeenCalledWith('ana', { transfer_email: 'ana@example.com' }); });
});

it("never shows one participant's details under another's name", () => {
  payer('ana');
  edit([], [{ ...people[0], transfer_name: 'Ana Soto', transfer_rut: '12345678-5' }, people[1]]);
  fireEvent.click(details());
  // Wrong and not saved: it goes away with her too
  screen.getByLabelText('RUT').focus();
  type('9');
  fireEvent.click(screen.getByRole('button', { name: 'Pagó Ana' }));
  fireEvent.click(screen.getByRole('button', { name: 'Benja' }));
  expect(details()).toHaveTextContent('Agregar datos para transferir');
  fireEvent.click(details());
  expect(screen.getByLabelText('Nombre y apellido')).toHaveValue('');
  expect(screen.getByLabelText('RUT')).toHaveValue('');
  expect(screen.queryByDisplayValue(/Soto|12\.345/)).not.toBeInTheDocument();
});

it('opens by itself when a detail was not saved, and says so on the participant once they are not the payer', async () => {
  payer('ana');
  actions.updatePaymentDetails.mockResolvedValue({ ok: false, error: 'unexpected' });
  edit([], [{ ...people[0], transfer_name: 'Ana Soto' }, people[1]]);
  fireEvent.click(details());
  screen.getByLabelText('Correo').focus();
  type('ana@example.com');
  fireEvent.click(details());
  await waitFor(() => { expect(screen.getByLabelText('Correo')).toHaveAccessibleDescription(es.errors.notSaved); });
  expect(screen.getByLabelText('Correo')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Pagó Ana' }));
  fireEvent.click(screen.getByRole('button', { name: 'Benja' }));
  expect(screen.getByText(es.errors.notSaved)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
});
