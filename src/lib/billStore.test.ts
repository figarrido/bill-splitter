import { beforeEach, expect, it, vi } from 'vitest';

import { createBillStore } from './billStore';

import type { Assignment } from '@/types/index';

const actions = vi.hoisted(() => ({
  updateBillName: vi.fn(),
  updateBillTip: vi.fn(),
  updateBillPayer: vi.fn(),
  updateBillDiscount: vi.fn(),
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

const ok = { ok: true, data: null };
const failure = { ok: false, error: 'unexpected' };
const ana = { participant_id: 'ana', name: 'Ana' };
const schop = { item_id: 'schop', name: 'Schop', price: 3500, quantity: 1, assignee_ids: ['ana'], units: {}, split: 'equal' as const, portions: {} };

/** An action that answers only when told to. */
function slow(action: ReturnType<typeof vi.fn>) {
  let answer: (result: unknown) => void = () => undefined;
  action.mockReturnValueOnce(new Promise((resolve) => { answer = resolve; }));
  return (result: unknown = ok) => { answer(result); };
}
const store = () => createBillStore('b1', { name: 'Cumple', tip_percentage: 10, participants: [ana], items: [schop] });

beforeEach(() => {
  for (const action of Object.values(actions)) {
    action.mockReset().mockResolvedValue(ok);
  }
});

it('shows a new item at once, and saves what was done to it before the server answered, in order', async () => {
  const bill = store();
  const answer = slow(actions.addItem);
  const id = bill.addItem('Pisco sour', 5000);
  expect(bill.getState().items.at(-1)).toEqual({ item_id: id, name: 'Pisco sour', price: 5000, quantity: 1, assignee_ids: [], units: {}, split: 'equal', portions: {} });

  await vi.waitFor(() => { expect(actions.addItem).toHaveBeenCalledWith('b1', 'Pisco sour', 5000, id); });
  bill.editItem(id, { name: 'Pisco sour catedral' });
  bill.toggleAssignee(id, 'ana');
  expect(actions.updateItem).not.toHaveBeenCalled();
  expect(actions.setAssignees).not.toHaveBeenCalled();

  answer();
  await bill.settled();
  expect(actions.updateItem.mock.calls).toEqual([[id, { name: 'Pisco sour catedral' }]]);
  expect(actions.setAssignees.mock.calls).toEqual([[id, { assignee_ids: ['ana'], units: {}, split: 'equal', portions: {} }]]);
  expect(bill.getState().errors).toEqual({});
});

it('sends two quick edits of one field one after the other, and the last one stays', async () => {
  const bill = store();
  const answer = slow(actions.updateItem);
  bill.editItem('schop', { price: 4000 });
  await vi.waitFor(() => { expect(actions.updateItem).toHaveBeenCalledTimes(1); });
  bill.editItem('schop', { price: 4500 });
  expect(actions.updateItem).toHaveBeenCalledTimes(1);
  answer();
  await bill.settled();
  expect(actions.updateItem.mock.calls).toEqual([['schop', { price: 4000 }], ['schop', { price: 4500 }]]);
  expect(bill.getState().items[0].price).toBe(4500);
});

it('sends nothing when nothing changed', async () => {
  const bill = store();
  bill.editItem('schop', { name: 'Schop' });
  await bill.settled();
  expect(actions.updateItem).not.toHaveBeenCalled();
});

it('marks only the field that was not saved, keeps what was typed, and saves it on retry', async () => {
  const bill = store();
  actions.updateItem.mockResolvedValueOnce(failure);
  bill.editItem('schop', { price: 4500 });
  await bill.settled();
  expect(bill.getState().errors).toEqual({ 'schop.price': 'notSaved' });
  expect(bill.getState().items[0].price).toBe(4500);
  expect(bill.hasUnsaved()).toBe(true);

  bill.retry();
  await bill.settled();
  expect(actions.updateItem).toHaveBeenLastCalledWith('schop', { price: 4500 });
  expect(bill.getState().errors).toEqual({});
  expect(bill.hasUnsaved()).toBe(false);
});

it('sends the old value again when a save that failed may have arrived', async () => {
  const bill = store();
  actions.updateItem.mockRejectedValueOnce(new Error('Failed to fetch'));
  bill.editItem('schop', { price: 4500 });
  await bill.settled();
  bill.editItem('schop', { price: 3500 });
  await bill.settled();
  expect(actions.updateItem).toHaveBeenLastCalledWith('schop', { price: 3500 });
});

it('keeps an item that could not be added, and adds it with its later changes', async () => {
  const bill = store();
  actions.addItem.mockRejectedValueOnce(new Error('Failed to fetch'));
  const id = bill.addItem('Papas', 6000);
  await bill.settled();
  expect(bill.getState().errors).toEqual({ [`${id}.name`]: 'notSaved' });

  bill.editItem(id, { quantity: 2 });
  await bill.settled();
  expect(actions.addItem).toHaveBeenLastCalledWith('b1', 'Papas', 6000, id);
  expect(actions.updateItem).toHaveBeenLastCalledWith(id, { quantity: 2 });
  expect(bill.getState().errors).toEqual({});
});

it('raises the quantity when the same name and price are typed again, saved or not', async () => {
  const bill = store();
  expect(bill.addItem(' schop ', 3500)).toBe('schop');
  expect(bill.getState().items).toEqual([{ ...schop, quantity: 2 }]);
  const id = bill.addItem('Agua', 1000);
  expect(bill.addItem('agua', 1000)).toBe(id);
  expect(bill.addItem('Agua', 1500)).not.toBe(id);
  await bill.settled();
  expect(actions.updateItem).toHaveBeenCalledWith('schop', { quantity: 2 });
  expect(actions.updateItem).toHaveBeenCalledWith(id, { quantity: 2 });
});

it('takes a deleted item away at once, never adds it if it had not been sent, and brings it back if it stays', async () => {
  const bill = store();
  const id = bill.addItem('Agua', 1000);
  bill.deleteItem(id);
  await bill.settled();
  expect(actions.addItem).not.toHaveBeenCalled();
  expect(actions.deleteItem).not.toHaveBeenCalled();

  actions.deleteItem.mockResolvedValueOnce(failure);
  bill.deleteItem('schop');
  expect(bill.getState().items).toEqual([]);
  await bill.settled();
  expect(bill.getState().items).toEqual([schop]);
  expect(bill.getState().errors).toEqual({ 'schop.name': 'notDeleted' });
});

it('forgets the error of an item deleted while its save was failing', async () => {
  const bill = store();
  const answer = slow(actions.addItem);
  const id = bill.addItem('Agua', 1000);
  await vi.waitFor(() => { expect(actions.addItem).toHaveBeenCalled(); });
  bill.deleteItem(id);
  answer(failure);
  await bill.settled();
  // It may have arrived
  expect(actions.deleteItem).toHaveBeenCalledWith(id);
  expect(bill.hasUnsaved()).toBe(false);
});

it('assigns a participant the server has not saved yet', async () => {
  const bill = store();
  expect(bill.addParticipant('Benja')).toBeUndefined();
  const { participant_id: benja } = bill.getState().participants[1];
  bill.toggleAssignee('schop', benja);
  await bill.settled();
  expect(actions.addParticipant).toHaveBeenCalledWith('b1', 'Benja', benja);
  expect(actions.setAssignees).toHaveBeenCalledWith('schop', { assignee_ids: ['ana', benja], units: {}, split: 'equal', portions: {} });
  expect(actions.addParticipant.mock.invocationCallOrder[0]).toBeLessThan(actions.setAssignees.mock.invocationCallOrder[0]);
});

it('refuses a participant whose name is taken, without asking the server', () => {
  const bill = store();
  expect(bill.addParticipant('Ana')).toBe('participantExists');
  expect(bill.getState().participants).toEqual([ana]);
});

it('brings back a participant that could not be removed, with what they had', async () => {
  const bill = store();
  actions.deleteParticipant.mockResolvedValueOnce(failure);
  bill.removeParticipant('ana');
  expect(bill.getState().items[0].assignee_ids).toEqual([]);
  await bill.settled();
  expect(bill.getState().participants).toEqual([ana]);
  expect(bill.getState().items[0].assignee_ids).toEqual(['ana']);
  expect(bill.getState().errors).toEqual({ 'ana.name': 'notDeleted' });
});

it('saves the name and the tip apart: one can fail alone', async () => {
  const bill = store();
  actions.updateBillTip.mockResolvedValueOnce(failure);
  bill.editBill({ tip_percentage: 15 });
  bill.editBill({ name: 'Cumple de la Javi' });
  await bill.settled();
  expect(actions.updateBillName).toHaveBeenCalledWith('b1', 'Cumple de la Javi');
  // The second change sent the tip again
  expect(actions.updateBillTip).toHaveBeenCalledTimes(2);
  expect(bill.getState().errors).toEqual({});
});

const equal = { split: 'equal', assignee_ids: ['ana'], units: {}, portions: {} } as const;

it('saves how an item is split with who had it, in one call, and only when it changes', async () => {
  const bill = store();
  // One of three is not the same as all of it, with the same units
  bill.assign('schop', { split: 'units' });
  await bill.settled();
  bill.assign('schop', { units: { ana: 2 } });
  await bill.settled();
  bill.editItem('schop', { price: 4000 });
  bill.assign('schop', { units: { ana: 1 } });
  expect(bill.getState().items[0].units).toEqual({});
  await bill.settled();
  bill.assign('schop', { split: 'portions', units: {}, portions: { ana: [2] } });
  await bill.settled();
  bill.assign('schop', { portions: { ana: [1, 2] } });
  await bill.settled();
  bill.assign('schop', {});
  await bill.settled();
  expect(actions.setAssignees.mock.calls).toEqual([
    ['schop', { ...equal, split: 'units' }],
    ['schop', { ...equal, split: 'units', units: { ana: 2 } }],
    ['schop', { ...equal, split: 'units' }],
    ['schop', { ...equal, split: 'portions', portions: { ana: [2] } }],
    ['schop', { ...equal, split: 'portions', portions: { ana: [1, 2] } }],
  ]);
});

it('keeps who had what when the quantity changes', async () => {
  const bill = store();
  bill.assign('schop', { split: 'portions', portions: { ana: [1, 3] } });
  await bill.settled();
  actions.setAssignees.mockClear();
  bill.editItem('schop', { quantity: 3 });
  bill.editItem('schop', { quantity: 1 });
  await bill.settled();
  expect(bill.getState().items[0]).toMatchObject({ quantity: 1, portions: { ana: [1, 3] } });
  expect(actions.setAssignees).not.toHaveBeenCalled();
});

it('forgets the units of somebody taken off the item', async () => {
  const bill = store();
  bill.assign('schop', { split: 'units', units: { ana: 3 } });
  await bill.settled();
  bill.toggleAssignee('schop', 'ana');
  bill.toggleAssignee('schop', 'ana');
  expect(bill.getState().items[0]).toMatchObject({ assignee_ids: ['ana'], units: {} });
  await bill.settled();
  expect(actions.setAssignees).toHaveBeenLastCalledWith('schop', { ...equal, split: 'units' });
});

it.each<Partial<Assignment>>([{ split: 'units', units: { ana: 2 } }, { split: 'portions', portions: { ana: [1, 2] } }])(
  'brings back what a participant that could not be removed had by $split',
  async (had) => {
    const bill = store();
    bill.assign('schop', had);
    await bill.settled();
    actions.deleteParticipant.mockResolvedValueOnce(failure);
    bill.removeParticipant('ana');
    expect(bill.getState().items[0]).toMatchObject({ assignee_ids: [], units: {}, portions: {} });
    await bill.settled();
    expect(bill.getState().items[0]).toMatchObject({ assignee_ids: ['ana'], ...had });
  },
);

it('sends it all again on retry when it could not be saved', async () => {
  const bill = store();
  actions.setAssignees.mockResolvedValueOnce(failure);
  bill.assign('schop', { split: 'units', units: { ana: 2 } });
  await bill.settled();
  expect(bill.getState().errors).toEqual({ 'schop.assignee_ids': 'notSaved' });
  bill.retry();
  await bill.settled();
  expect(bill.getState().errors).toEqual({});
  expect(actions.setAssignees).toHaveBeenLastCalledWith('schop', { ...equal, split: 'units', units: { ana: 2 } });
});

it('saves both kinds of an item discount together, and clears it', async () => {
  const bill = store();
  bill.editItem('schop', { discount_percentage: 20, discount_amount: null });
  await bill.settled();
  bill.editItem('schop', { discount_percentage: null, discount_amount: 500 });
  await bill.settled();
  bill.editItem('schop', { discount_percentage: null, discount_amount: null });
  await bill.settled();
  expect(actions.updateItem.mock.calls.slice(1)).toEqual([
    ['schop', { discount_percentage: null, discount_amount: 500 }],
    ['schop', { discount_amount: null }],
  ]);
});

it("saves only what changed of the bill's discount, and marks it when it fails", async () => {
  const bill = store();
  bill.editBill({ discount_percentage: 30, discount_amount: null });
  await bill.settled();
  actions.updateBillDiscount.mockResolvedValueOnce(failure);
  bill.editBill({ discount_cap: 10000 });
  await bill.settled();
  expect(actions.updateBillDiscount).toHaveBeenLastCalledWith('b1', { discount_cap: 10000 });
  expect(bill.getState().errors).toEqual({ 'bill.discount_cap': 'notSaved' });
  bill.retry();
  await bill.settled();
  expect(bill.getState().errors).toEqual({});
  // All three in one save: the database refuses an amount with a cap
  bill.editBill({ discount_percentage: null, discount_amount: 5000, discount_cap: null });
  await bill.settled();
  expect(actions.updateBillDiscount).toHaveBeenLastCalledWith('b1', { discount_percentage: null, discount_amount: 5000, discount_cap: null });
  expect(actions.updateBillTip).not.toHaveBeenCalled();
});

it('saves a payer the server has not saved yet, and sends them again after the participant on retry', async () => {
  const bill = store();
  actions.addParticipant.mockResolvedValueOnce(failure);
  actions.updateBillPayer.mockResolvedValueOnce(failure);
  bill.addParticipant('Benja');
  const { participant_id: benja } = bill.getState().participants[1];
  bill.editBill({ payer_id: benja });
  await bill.settled();
  expect(bill.getState().errors).toEqual({ [`${benja}.name`]: 'notSaved', 'bill.payer_id': 'notSaved' });
  bill.retry();
  await bill.settled();
  expect(bill.getState().errors).toEqual({});
  expect(actions.updateBillPayer).toHaveBeenLastCalledWith('b1', benja);
  expect(actions.addParticipant.mock.invocationCallOrder[1]).toBeLessThan(actions.updateBillPayer.mock.invocationCallOrder[1]);
});

it('has no payer once they are removed, and has them back when they could not be', async () => {
  const bill = store();
  bill.editBill({ payer_id: 'ana' });
  await bill.settled();
  actions.deleteParticipant.mockResolvedValueOnce(failure);
  bill.removeParticipant('ana');
  expect(bill.getState().payer_id).toBeNull();
  await bill.settled();
  expect(bill.getState().payer_id).toBe('ana');
  // What bringing them back sends again
  await bill.settled();

  bill.removeParticipant('ana');
  await bill.settled();
  expect(bill.getState()).toMatchObject({ payer_id: null, participants: [], errors: {} });
  // The database cleared it by itself
  expect(actions.updateBillPayer.mock.calls).toEqual([['b1', 'ana']]);
});

it('forgets a payer that was not saved when they are removed', async () => {
  const bill = store();
  actions.updateBillPayer.mockResolvedValueOnce(failure);
  bill.editBill({ payer_id: 'ana' });
  bill.removeParticipant('ana');
  await bill.settled();
  bill.addParticipant('Benja');
  await bill.settled();
  expect(bill.getState().errors).toEqual({});

  const other = store();
  actions.updateBillPayer.mockResolvedValueOnce(failure);
  other.editBill({ payer_id: 'ana' });
  await other.settled();
  expect(other.getState().errors).toEqual({ 'bill.payer_id': 'notSaved' });
  other.removeParticipant('ana');
  await other.settled();
  expect(other.getState().errors).toEqual({});
  expect(other.hasUnsaved()).toBe(false);
});

it('saves how to pay somebody the server has not saved yet, only what changed, and marks the field that failed', async () => {
  const bill = store();
  bill.addParticipant('Benja');
  const { participant_id: benja } = bill.getState().participants[1];
  bill.editParticipant(benja, { transfer_rut: '12345678-5' });
  expect(bill.getState().participants[1]).toMatchObject({ name: 'Benja', transfer_rut: '12345678-5' });
  await bill.settled();
  expect(actions.updatePaymentDetails.mock.calls).toEqual([[benja, { transfer_rut: '12345678-5' }]]);
  expect(actions.addParticipant.mock.invocationCallOrder[0]).toBeLessThan(actions.updatePaymentDetails.mock.invocationCallOrder[0]);

  actions.updatePaymentDetails.mockResolvedValueOnce(failure);
  bill.editParticipant(benja, { transfer_email: 'benja@example.com' });
  await bill.settled();
  expect(bill.getState().errors).toEqual({ [`${benja}.transfer_email`]: 'notSaved' });
  bill.retry();
  await bill.settled();
  expect(actions.updatePaymentDetails).toHaveBeenLastCalledWith(benja, { transfer_email: 'benja@example.com' });
  expect(bill.getState().errors).toEqual({});
  expect(actions.addParticipant).toHaveBeenCalledTimes(1);
});

it('keeps the details with their participant when another one is the payer, and forgets them when they are removed', async () => {
  const bill = store();
  bill.addParticipant('Benja');
  bill.editBill({ payer_id: 'ana' });
  bill.editParticipant('ana', { transfer_rut: '12345678-5' });
  bill.editBill({ payer_id: bill.getState().participants[1].participant_id });
  expect(bill.getState().participants[1]).not.toHaveProperty('transfer_rut');
  actions.updatePaymentDetails.mockResolvedValueOnce(failure);
  bill.removeParticipant('ana');
  bill.editParticipant('ana', { transfer_rut: '7654321-6' });
  await bill.settled();
  expect(JSON.stringify(bill.getState())).not.toContain('transfer_rut');
  expect(actions.updatePaymentDetails).not.toHaveBeenCalled();
  expect(bill.hasUnsaved()).toBe(false);
});
