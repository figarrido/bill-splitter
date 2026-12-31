import { updateBillDiscount, updateBillName, updateBillPayer, updateBillTip } from '@/actions/bill';
import { addItem, deleteItem, updateItem } from '@/actions/item';
import { addParticipant, deleteParticipant, setAssignees, updatePaymentDetails } from '@/actions/participant';
import { PAYMENT_FIELDS } from '@/utils/payment';
import { onlyUneven, splitOf, unitsOf } from '@/utils/split';

import type { ActionResult, Assignment, BillDiscount, BillToSplit, ErrorCode, PaymentDetails, ViewItem, ViewParticipant } from '@/types/index';

/** A participant and how to pay them back, which matters while they are the payer. */
export type EditedParticipant = ViewParticipant & PaymentDetails;

/** The bill as its organizer sees it: with every change made, saved or not. */
export interface BillState extends BillToSplit {
  name: string;
  participants: EditedParticipant[];
  /** What went wrong with a save, by field: `<id>.<field>`, where the bill's own id is `bill`. */
  errors: Partial<Record<string, ErrorCode>>;
}

type BillFields = Pick<BillState, 'name' | 'tip_percentage' | 'payer_id'> & BillDiscount;
type ItemFields = Pick<ViewItem, (typeof ITEM_FIELDS)[number]>;

const DISCOUNT_FIELDS = ['discount_percentage', 'discount_amount', 'discount_cap'] as const;
const ITEM_FIELDS = ['name', 'price', 'quantity', 'discount_percentage', 'discount_amount'] as const;
const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const portionsOf = ({ portions }: Partial<Assignment>, id: string) => (portions?.[id] ?? []).join();
/** Whether both are split the same way, among the same people, with the same units and portions. */
const sameAssignment = ({ assignee_ids, ...a }: Partial<ViewItem>, b: ViewItem) =>
  assignee_ids?.length === b.assignee_ids.length && splitOf({ ...a, assignee_ids }) === splitOf(b)
  && assignee_ids.every((id) => b.assignee_ids.includes(id) && unitsOf(a, id) === unitsOf(b, id) && portionsOf(a, id) === portionsOf(b, id));
/** Without what was of those who no longer have it. */
const tidy = ({ assignee_ids, split, units = {}, portions = {} }: Assignment): Assignment => ({
  assignee_ids,
  split,
  units: onlyUneven(units, assignee_ids),
  portions: Object.fromEntries(Object.entries(portions).filter(([id]) => assignee_ids.includes(id))),
});

/**
 * The edit screen's bill. A change shows at once and is saved behind, one save at a time in the order they were made,
 * so a new item can be edited and assigned before the server has it. A save that fails leaves the change on the screen
 * with an error on its field; the next change of the same item, or `retry`, sends it again.
 */
export function createBillStore(billId: string, initial: Omit<BillState, 'errors'>) {
  let state: BillState = { ...initial, errors: {} };
  const listeners = new Set<() => void>();
  let queue = Promise.resolve();
  let waiting = 0;

  // What the server surely has. A failed save may have arrived, so it takes its fields away from here;
  // null is an item or participant whose first save failed.
  const savedBill: Partial<BillFields> = { ...initial };
  const savedItems = new Map<string, Partial<ViewItem> | null>(initial.items.map((item) => [item.item_id, { ...item }]));
  const savedParticipants = new Map<string, PaymentDetails | null>(initial.participants.map((p) => [p.participant_id, { ...p }]));

  function set(change: Partial<BillState>) {
    state = { ...state, ...change };
    listeners.forEach((listener) => { listener(); });
  }
  function setError(key: string, error?: ErrorCode) {
    if (state.errors[key] !== error) {
      set({ errors: Object.fromEntries(Object.entries({ ...state.errors, [key]: error }).filter(([, e]) => e)) });
    }
  }
  function forget(id: string) {
    set({ errors: Object.fromEntries(Object.entries(state.errors).filter(([key]) => !key.startsWith(`${id}.`))) });
  }
  const findItem = (id: string) => state.items.find((item) => item.item_id === id);
  function patchItem(id: string, change: Partial<ViewItem>) {
    set({ items: state.items.map((item) => (item.item_id === id ? { ...item, ...change } : item)) });
  }

  function enqueue(save: () => Promise<void>) {
    waiting++;
    queue = queue.then(save).finally(() => { waiting--; });
  }
  /** Runs one save and says on its fields how it went. A lost connection throws, unlike anything the server answers. */
  async function send(keys: string[], action: () => Promise<ActionResult<unknown>>): Promise<boolean> {
    const result = await action().catch(() => ({ ok: false, error: 'unexpected' }) as const);
    const error = result.ok || result.error !== 'unexpected' ? undefined : 'notSaved';
    keys.forEach((key) => { setError(key, result.ok ? undefined : error ?? result.error); });
    return result.ok;
  }

  async function saveBill() {
    const { name, tip_percentage } = state;
    if (savedBill.name !== name) {
      savedBill.name = (await send(['bill.name'], () => updateBillName(billId, name))) ? name : undefined;
    }
    if (savedBill.tip_percentage !== tip_percentage) {
      const sent = await send(['bill.tip_percentage'], () => updateBillTip(billId, tip_percentage));
      savedBill.tip_percentage = sent ? tip_percentage : undefined;
    }
    const { payer_id } = state;
    if (savedBill.payer_id !== payer_id) {
      savedBill.payer_id = (await send(['bill.payer_id'], () => updateBillPayer(billId, payer_id ?? null))) ? payer_id : undefined;
    }
    const now = state;
    const changed = DISCOUNT_FIELDS.filter((field) => savedBill[field] !== now[field]);
    if (changed.length > 0) {
      const patch: BillDiscount = Object.fromEntries(changed.map((field) => [field, now[field]]));
      const sent = await send(changed.map((field) => `bill.${field}`), () => updateBillDiscount(billId, patch));
      Object.assign(savedBill, sent ? patch : Object.fromEntries(changed.map((field) => [field, undefined])));
    }
  }

  async function saveItem(id: string) {
    const item = findItem(id);
    if (!item) {
      return;
    }
    let saved = savedItems.get(id);
    if (!saved) {
      if (!(await send([`${id}.name`], () => addItem(billId, item.name, item.price, id)))) {
        savedItems.set(id, null);
        return;
      }
      saved = { name: item.name, price: item.price, quantity: 1, assignee_ids: [], split: 'equal' };
      savedItems.set(id, saved);
    }

    const known = saved;
    const fields = ITEM_FIELDS.filter((field) => known[field] !== item[field]);
    if (fields.length > 0) {
      const patch: Partial<ItemFields> = Object.fromEntries(fields.map((field) => [field, item[field]]));
      const sent = await send(fields.map((field) => `${id}.${field}`), () => updateItem(id, patch));
      Object.assign(known, sent ? patch : Object.fromEntries(fields.map((field) => [field, undefined])));
    }
    if (!sameAssignment(known, item)) {
      const { assignee_ids, units, split = splitOf(item), portions } = item;
      const now = { assignee_ids, units, split, portions };
      const sent = await send([`${id}.assignee_ids`], () => setAssignees(id, now));
      Object.assign(known, sent ? now : { assignee_ids: undefined });
    }
  }

  async function saveParticipant(id: string) {
    const participant = state.participants.find((p) => p.participant_id === id);
    if (!participant) {
      return;
    }
    let saved = savedParticipants.get(id);
    if (!saved) {
      if (!(await send([`${id}.name`], () => addParticipant(billId, participant.name, id)))) {
        savedParticipants.set(id, null);
        return;
      }
      saved = {};
      savedParticipants.set(id, saved);
    }

    const known = saved;
    const fields = PAYMENT_FIELDS.filter((field) => known[field] !== participant[field]);
    if (fields.length > 0) {
      const patch: PaymentDetails = Object.fromEntries(fields.map((field) => [field, participant[field]]));
      const sent = await send(fields.map((field) => `${id}.${field}`), () => updatePaymentDetails(id, patch));
      Object.assign(known, sent ? patch : Object.fromEntries(fields.map((field) => [field, undefined])));
    }
  }

  return {
    getState: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    /** Resolves once every save made so far has been answered. */
    settled: () => queue,
    /** Whether closing the page now would lose something. */
    hasUnsaved: () => waiting > 0 || Object.values(state.errors).includes('notSaved'),

    editBill(change: Partial<BillFields>) {
      set(change);
      enqueue(saveBill);
    },

    /** Adds an item, or one more of the one with the same name and price. Returns its id. */
    addItem(name: string, price: number): string {
      const twin = state.items.find((item) => item.price === price && sameName(item.name, name));
      const id = twin?.item_id ?? crypto.randomUUID();
      if (twin) {
        patchItem(id, { quantity: twin.quantity + 1 });
      } else {
        set({ items: [...state.items, { item_id: id, name: name.trim(), price, quantity: 1, assignee_ids: [], units: {}, split: 'equal', portions: {} }] });
      }
      enqueue(() => saveItem(id));
      return id;
    },
    editItem(id: string, change: Partial<ItemFields>) {
      patchItem(id, change);
      enqueue(() => saveItem(id));
    },
    toggleAssignee(id: string, participantId: string) {
      const ids = findItem(id)?.assignee_ids ?? [];
      this.assign(id, { assignee_ids: ids.includes(participantId) ? ids.filter((other) => other !== participantId) : [...ids, participantId] });
    },
    /** Who had it and how it is split among them, from `src/utils/split.ts`. */
    assign(id: string, change: Partial<Assignment>) {
      const item = findItem(id);
      if (item) {
        patchItem(id, tidy({ ...item, ...change }));
        enqueue(() => saveItem(id));
      }
    },
    deleteItem(id: string) {
      const index = state.items.findIndex((item) => item.item_id === id);
      const item = state.items[index];
      set({ items: state.items.filter((other) => other !== item) });
      forget(id);
      enqueue(async () => {
        // Again: the save on its way may have failed since
        forget(id);
        const saved = savedItems.get(id);
        if (saved === undefined) {
          return;
        }
        const result = await deleteItem(id).catch(() => ({ ok: false }));
        if (!result.ok && saved) {
          set({ items: state.items.toSpliced(index, 0, item) });
          setError(`${id}.name`, 'notDeleted');
        }
      });
    },

    /** Returns what is wrong with the name, if anything. */
    addParticipant(name: string): ErrorCode | undefined {
      if (state.participants.some((p) => p.name === name.trim())) {
        return 'participantExists';
      }
      const id = crypto.randomUUID();
      set({ participants: [...state.participants, { participant_id: id, name: name.trim() }] });
      enqueue(() => saveParticipant(id));
    },
    editParticipant(id: string, change: PaymentDetails) {
      set({ participants: state.participants.map((p) => (p.participant_id === id ? { ...p, ...change } : p)) });
      enqueue(() => saveParticipant(id));
    },
    removeParticipant(id: string) {
      const index = state.participants.findIndex((p) => p.participant_id === id);
      const participant = state.participants[index];
      const had = new Map(state.items.filter((item) => item.assignee_ids.includes(id)).map((item) => [item.item_id, item]));
      const paid = state.payer_id === id;
      set({
        ...(paid && { payer_id: null }),
        participants: state.participants.filter((other) => other !== participant),
        items: state.items.map((item) => ({ ...item, ...tidy({ ...item, assignee_ids: item.assignee_ids.filter((other) => other !== id) }) })),
      });
      function forgetThem() {
        forget(id);
        if (paid && !state.payer_id) {
          setError('bill.payer_id');
        }
      }
      forgetThem();
      enqueue(async () => {
        // Again: the save on its way may have failed since
        forgetThem();
        const saved = savedParticipants.get(id);
        if (saved === undefined) {
          return;
        }
        const result = await deleteParticipant(id).catch(() => ({ ok: false }));
        if (result.ok) {
          // The database took them off their items too, and off the bill
          if (savedBill.payer_id === id) {
            savedBill.payer_id = null;
          }
          for (const item of savedItems.values()) {
            if (item?.assignee_ids) {
              item.assignee_ids = item.assignee_ids.filter((other) => other !== id);
            }
          }
        } else if (saved) {
          set({
            participants: state.participants.toSpliced(index, 0, participant),
            items: state.items.map((item) => {
              const before = had.get(item.item_id);
              return before ? {
                ...item,
                ...tidy({
                  ...item,
                  assignee_ids: [...item.assignee_ids, id],
                  units: { ...item.units, [id]: unitsOf(before, id) },
                  portions: { ...item.portions, ...(before.portions?.[id] && { [id]: before.portions[id] }) },
                }),
              } : item;
            }),
          });
          setError(`${id}.name`, 'notDeleted');
          // Details typed right before it may not have been sent
          enqueue(() => saveParticipant(id));
          if (paid && !state.payer_id) {
            set({ payer_id: id });
            enqueue(saveBill);
          }
        }
      });
    },

    /** Sends again everything that was not saved. */
    retry: () => {
      set({ errors: Object.fromEntries(Object.entries(state.errors).filter(([, error]) => error !== 'notSaved')) });
      state.participants.forEach((p) => { enqueue(() => saveParticipant(p.participant_id)); });
      state.items.forEach((item) => { enqueue(() => saveItem(item.item_id)); });
      // After the participants: one of them may be the payer
      enqueue(saveBill);
    },
  };
}

export type BillStore = ReturnType<typeof createBillStore>;
