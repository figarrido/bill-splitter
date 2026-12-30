'use client';

import { Minus, Plus, Trash2 } from 'lucide-react';
import { Fragment, useEffect, useRef, useState } from 'react';

import { addItem, deleteItem, updateItem } from '@/actions/item';
import { getItemsWithAssigneesByBillId, setAssignees } from '@/actions/participant';
import { type Dictionary } from '@/dictionaries/es';
import { type ActionResult, type ErrorCode, type ItemWithAssignees, type Participant } from '@/types/index';
import { calculateShares, formatCurrency } from '@/utils/calculations';

interface ItemListProps {
  billId: string;
  tipPercentage: number;
  participants: Participant[];
  t: Dictionary;
  onUnassignedChange?: (hasUnassignedItems: boolean) => void;
}

export default function ItemList({
  billId,
  tipPercentage,
  participants,
  t,
  onUnassignedChange,
}: ItemListProps) {
  const [items, setItems] = useState<ItemWithAssignees[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ErrorCode>();

  // New-item row
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState<number | ''>('');
  const [submitting, setSubmitting] = useState(false);

  // Duplicate flash
  const [flashingId, setFlashingId] = useState<string | null>(null);

  const newNameRef = useRef<HTMLInputElement>(null);
  const rowRefs = useRef<Map<string, HTMLTableRowElement>>(new Map());

  /** Says what went wrong with a change, or takes that away once one works. */
  function showError(result: ActionResult<unknown>) {
    setError(result.ok ? undefined : result.error);
  }

  useEffect(() => {
    async function load() {
      const result = await getItemsWithAssigneesByBillId(billId);
      if (result.ok) {
        setItems(result.data);
      }
      showError(result);
      setLoading(false);
    }
    void load();
  }, [billId]);

  const { subtotal, tip, total, hasUnassignedItems } = calculateShares({
    items,
    participants,
    tip_percentage: tipPercentage,
  });

  // Notify parent after any items or participants change
  const warnUnassigned = participants.length > 0 && hasUnassignedItems;
  useEffect(() => {
    onUnassignedChange?.(warnUnassigned);
  }, [warnUnassigned, onUnassignedChange]);

  // When participants list changes, filter out stale assignee_ids for removed participants.
  // Adjusts state during render instead of in an effect, so it doesn't trigger a cascading render.
  const [prevParticipants, setPrevParticipants] = useState(participants);
  if (participants !== prevParticipants) {
    setPrevParticipants(participants);
    const participantIdSet = new Set(participants.map((p) => p.participant_id));
    setItems((prev) =>
      prev.map((item) => ({
        ...item,
        assignee_ids: item.assignee_ids.filter((id) => participantIdSet.has(id)),
      })),
    );
  }

  function findDuplicate(name: string, price: number): ItemWithAssignees | undefined {
    return items.find(
      (i) =>
        i.name.trim().toLowerCase() === name.trim().toLowerCase() &&
        i.price === price,
    );
  }

  async function handleChipToggle(itemId: string, participantId: string) {
    const item = items.find((i) => i.item_id === itemId);
    if (!item) {return;}

    const newIds = item.assignee_ids.includes(participantId)
      ? item.assignee_ids.filter((id) => id !== participantId)
      : [...item.assignee_ids, participantId];

    setItems((prev) =>
      prev.map((i) => (i.item_id === itemId ? { ...i, assignee_ids: newIds } : i)),
    );

    const result = await setAssignees(itemId, newIds);
    showError(result);
    if (!result.ok) {
      const refetch = await getItemsWithAssigneesByBillId(billId);
      if (refetch.ok) {setItems(refetch.data);}
    }
  }

  async function handleSubmitNewItem() {
    if (submitting) {
      return;
    }
    const trimmedName = newName.trim();
    const price = typeof newPrice === 'number' ? newPrice : NaN;
    if (!trimmedName || isNaN(price) || price < 0) {
      return;
    }

    setSubmitting(true);
    try {
      const dup = findDuplicate(trimmedName, price);
      if (dup) {
        const result = await updateItem(dup.item_id, { quantity: dup.quantity + 1 });
        showError(result);
        if (!result.ok) {
          return;
        }
        setItems((prev) =>
          prev.map((i) =>
            i.item_id === result.data.item_id
              ? { ...result.data, assignee_ids: i.assignee_ids }
              : i,
          ),
        );
        const rowEl = rowRefs.current.get(dup.item_id);
        rowEl?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        setFlashingId(dup.item_id);
        setTimeout(() => {
          setFlashingId(null);
        }, 1000);
      } else {
        const result = await addItem(billId, trimmedName, price);
        showError(result);
        if (!result.ok) {
          return;
        }
        setItems((prev) => [...prev, { ...result.data, assignee_ids: [] }]);
      }
      setNewName('');
      setNewPrice('');
      newNameRef.current?.focus();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdateItemName(item: ItemWithAssignees, name: string) {
    const result = await updateItem(item.item_id, { name });
    showError(result);
    if (result.ok) {
      setItems((prev) =>
        prev.map((i) =>
          i.item_id === result.data.item_id
            ? { ...result.data, assignee_ids: i.assignee_ids }
            : i,
        ),
      );
    }
  }

  async function handleUpdateItemPrice(item: ItemWithAssignees, price: number) {
    const result = await updateItem(item.item_id, { price });
    showError(result);
    if (result.ok) {
      setItems((prev) =>
        prev.map((i) =>
          i.item_id === result.data.item_id
            ? { ...result.data, assignee_ids: i.assignee_ids }
            : i,
        ),
      );
    }
  }

  async function handleUpdateItemQuantity(item: ItemWithAssignees, quantity: number) {
    const result = await updateItem(item.item_id, { quantity });
    showError(result);
    if (result.ok) {
      setItems((prev) =>
        prev.map((i) =>
          i.item_id === result.data.item_id
            ? { ...result.data, assignee_ids: i.assignee_ids }
            : i,
        ),
      );
    }
  }

  async function handleDecrementQuantity(item: ItemWithAssignees) {
    if (item.quantity === 1) {
      const result = await deleteItem(item.item_id);
      showError(result);
      if (result.ok) {
        setItems((prev) => prev.filter((i) => i.item_id !== item.item_id));
      }
    } else {
      await handleUpdateItemQuantity(item, item.quantity - 1);
    }
  }

  async function handleDeleteItem(item: ItemWithAssignees) {
    const result = await deleteItem(item.item_id);
    showError(result);
    if (result.ok) {
      setItems((prev) => prev.filter((i) => i.item_id !== item.item_id));
    }
  }

  if (loading) {
    return <p className="text-sm text-zinc-500">{t.items.loading}</p>;
  }

  return (
    <div>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-zinc-200 text-left text-xs text-zinc-500">
            <th className="pb-2 pr-2 font-medium">{t.items.item}</th>
            <th className="pb-2 pr-3 w-24 sm:w-28 text-right font-medium">{t.items.price}</th>
            <th className="pb-2 pr-2 text-center font-medium">{t.items.quantity}</th>
            <th className="pb-2 w-8" />
            {participants.length > 0 && <th className="pb-2 w-4" />}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <Fragment key={item.item_id}>
              <tr
                ref={(el) => {
                  if (el) {
                    rowRefs.current.set(item.item_id, el);
                  } else {
                    rowRefs.current.delete(item.item_id);
                  }
                }}
                className={
                  flashingId === item.item_id
                    ? 'bg-yellow-100 transition-colors'
                    : ''
                }
              >
                {/* Name */}
                <td className="py-1 pr-2">
                  <input
                    className="w-full rounded border border-transparent px-1 py-0.5 text-base text-zinc-900 focus:border-zinc-300 focus:outline-none focus:ring-1 focus:ring-zinc-300"
                    defaultValue={item.name}
                    type="text"
                    onBlur={(e) => {
                      void handleUpdateItemName(item, e.target.value);
                    }}
                  />
                </td>

                {/* Price */}
                <td className="py-1 pr-2 w-24 sm:w-28">
                  <input
                    className="w-full rounded border border-transparent px-1 py-0.5 text-right text-base text-zinc-900 focus:border-zinc-300 focus:outline-none focus:ring-1 focus:ring-zinc-300"
                    defaultValue={item.price}
                    min={0}
                    step={1}
                    type="number"
                    onBlur={(e) => {
                      const val = parseInt(e.target.value, 10);
                      if (!isNaN(val) && val >= 0) {
                        void handleUpdateItemPrice(item, val);
                      }
                    }}
                  />
                </td>

                {/* Quantity controls */}
                <td className="py-1 pr-2">
                  <div className="flex items-center justify-center gap-1">
                    <button
                      aria-label={t.items.decrease}
                      className="flex h-6 w-6 items-center justify-center rounded border border-zinc-300 text-zinc-600 hover:bg-zinc-100"
                      type="button"
                      onClick={() => {
                        void handleDecrementQuantity(item);
                      }}
                    >
                      <Minus size={12} />
                    </button>
                    <input
                      className="w-10 rounded border border-zinc-300 px-1 py-0.5 text-center text-base text-zinc-900 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
                      min={1}
                      step={1}
                      type="number"
                      value={item.quantity}
                      onBlur={(e) => {
                        const val = parseInt(e.target.value, 10);
                        if (!isNaN(val) && val >= 1) {
                          void handleUpdateItemQuantity(item, val);
                        }
                      }}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        if (!isNaN(val) && val >= 1) {
                          setItems((prev) =>
                            prev.map((i) =>
                              i.item_id === item.item_id ? { ...i, quantity: val } : i,
                            ),
                          );
                        }
                      }}
                    />
                    <button
                      aria-label={t.items.increase}
                      className="flex h-6 w-6 items-center justify-center rounded border border-zinc-300 text-zinc-600 hover:bg-zinc-100"
                      type="button"
                      onClick={() => {
                        void handleUpdateItemQuantity(item, item.quantity + 1);
                      }}
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                </td>

                {/* Delete */}
                <td className="py-1 text-right">
                  <button
                    aria-label={t.items.delete}
                    className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-red-500"
                    type="button"
                    onClick={() => {
                      void handleDeleteItem(item);
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </td>

                {/* Unassigned indicator — only shown when participants exist */}
                {participants.length > 0 && (
                  <td className="py-1 pl-1 w-4">
                    {item.assignee_ids.length === 0 && (
                      <span
                        aria-label={t.items.unassigned}
                        className="inline-block h-2 w-2 rounded-full bg-orange-400"
                        title={t.items.unassigned}
                      />
                    )}
                  </td>
                )}
              </tr>

              {/* Chips sub-row — only shown when participants exist */}
              {participants.length > 0 && (
                <tr>
                  <td className="pb-2 pt-0" colSpan={5}>
                    <div className="flex flex-wrap gap-1 pl-1">
                      {participants.map((participant) => (
                        <button
                          key={participant.participant_id}
                          className={
                            item.assignee_ids.includes(participant.participant_id)
                              ? 'rounded-full bg-zinc-800 px-2 py-0.5 text-xs text-white'
                              : 'rounded-full border border-zinc-300 px-2 py-0.5 text-xs text-zinc-600 hover:border-zinc-500'
                          }
                          type="button"
                          onClick={() => void handleChipToggle(item.item_id, participant.participant_id)}
                        >
                          {participant.name}
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              )}
            </Fragment>
          ))}

          {/* Add-item row */}
          <tr className="border-t border-zinc-100">
            <td className="pt-2 pr-2">
              <input
                ref={newNameRef}
                className="w-full rounded border border-zinc-300 px-2 py-1 text-base text-zinc-900 placeholder-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
                placeholder={t.items.item}
                type="text"
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleSubmitNewItem();
                  }
                }}
              />
            </td>
            <td className="pt-2 pr-2 w-24 sm:w-28">
              <input
                className="w-full rounded border border-zinc-300 px-2 py-1 text-right text-base text-zinc-900 placeholder-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
                min={0}
                placeholder="0"
                step={1}
                type="number"
                value={newPrice}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  setNewPrice(isNaN(val) ? '' : val);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleSubmitNewItem();
                  }
                }}
              />
            </td>
            <td className="pt-2 pr-2" />
            <td className="pt-2" />
            {participants.length > 0 && <td className="pt-2" />}
          </tr>
        </tbody>
      </table>

      {error ? (
        <p className="sticky bottom-14 mt-2 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {t.errors[error]}
        </p>
      ) : null}

      {/* Sticky footer — hidden when no items */}
      {items.length > 0 ? (
        <footer className="fixed bottom-0 left-0 right-0 border-t border-zinc-200 bg-white px-4 py-3">
          <div className="mx-auto flex max-w-2xl justify-between text-sm text-zinc-700">
            <span>{t.items.subtotal}: {formatCurrency(subtotal, t.locale)}</span>
            <span>
              {t.items.tip} ({tipPercentage}%): {formatCurrency(tip, t.locale)}
            </span>
            <span>{t.items.total}: {formatCurrency(total, t.locale)}</span>
          </div>
        </footer>
      ) : null}
    </div>
  );
}
