'use client';

import { Minus, Plus, Trash2, TriangleAlert } from 'lucide-react';
import { Fragment, useEffect, useRef, useState } from 'react';

import { addItem, deleteItem, updateItem } from '@/actions/item';
import { getItemsWithAssigneesByBillId, setAssignees } from '@/actions/participant';
import Chip from '@/components/ui/chip';
import Input from '@/components/ui/input';
import { ErrorMessage } from '@/components/ui/message';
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
        rowEl?.scrollIntoView({ block: 'nearest' });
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
    return <p className="text-muted-foreground">{t.items.loading}</p>;
  }

  return (
    <div>
      <table className="w-full">
        <thead>
          <tr className="type-small border-b border-dashed border-input text-left text-muted-foreground">
            <th className="pb-2 pr-2">{t.items.item}</th>
            <th className="pb-2 pr-3 w-22 sm:w-28 text-right">{t.items.price}</th>
            <th className="pb-2 pr-2 text-center">{t.items.quantity}</th>
            <td className="pb-2 w-8" />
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
                    ? 'bg-accent'
                    : ''
                }
              >
                {/* Name */}
                <td className="py-1 pr-2">
                  <Input
                    aria-label={t.items.item}
                    className="px-2"
                    defaultValue={item.name}
                    type="text"
                    onBlur={(e) => {
                      void handleUpdateItemName(item, e.target.value);
                    }}
                  />
                </td>

                {/* Price */}
                <td className="py-1 pr-2 w-22 sm:w-28">
                  <Input
                    aria-label={t.items.price}
                    className="type-money-input px-2 text-right"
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
                  <div className="flex items-center justify-center">
                    <button
                      aria-label={t.items.decrease}
                      className="flex h-12 w-6 items-center justify-center rounded-sm transition-colors duration-150 ease-out hover:bg-accent active:bg-accent"
                      type="button"
                      onClick={() => {
                        void handleDecrementQuantity(item);
                      }}
                    >
                      <Minus aria-hidden size={20} />
                    </button>
                    <Input
                      aria-label={t.items.quantity}
                      className="type-money-input w-10 px-1 text-center"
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
                      className="flex h-12 w-6 items-center justify-center rounded-sm transition-colors duration-150 ease-out hover:bg-accent active:bg-accent"
                      type="button"
                      onClick={() => {
                        void handleUpdateItemQuantity(item, item.quantity + 1);
                      }}
                    >
                      <Plus aria-hidden size={20} />
                    </button>
                  </div>
                </td>

                {/* Delete */}
                <td className="py-1 text-right">
                  <button
                    aria-label={t.items.delete}
                    className="flex h-12 w-6 items-center justify-center rounded-sm transition-colors duration-150 ease-out hover:bg-accent hover:text-destructive active:bg-accent"
                    type="button"
                    onClick={() => {
                      void handleDeleteItem(item);
                    }}
                  >
                    <Trash2 aria-hidden size={20} />
                  </button>
                </td>
              </tr>

              {/* Chips sub-row — only shown when participants exist */}
              {participants.length > 0 && (
                <tr>
                  <td className="pb-2 pt-0" colSpan={4}>
                    {item.assignee_ids.length === 0 ? (
                      <p className="type-small flex items-center gap-2 pt-1">
                        <TriangleAlert aria-hidden size={20} />
                        {t.items.unassigned}
                      </p>
                    ) : null}
                    <div className="flex flex-wrap gap-2 pt-1 pb-2">
                      {participants.map((participant) => (
                        <Chip
                          key={participant.participant_id}
                          pressed={item.assignee_ids.includes(participant.participant_id)}
                          onClick={() => void handleChipToggle(item.item_id, participant.participant_id)}
                        >
                          {participant.name}
                        </Chip>
                      ))}
                    </div>
                  </td>
                </tr>
              )}
            </Fragment>
          ))}

          {/* Add-item row */}
          <tr className="border-t border-dashed border-input">
            <td className="pt-2 pr-2">
              <Input
                ref={newNameRef}
                aria-label={t.items.item}
                className="px-2"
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
            <td className="pt-2 pr-2 w-22 sm:w-28">
              <Input
                aria-label={t.items.price}
                className="type-money-input px-2 text-right"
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
          </tr>
        </tbody>
      </table>

      {error ? (
        <ErrorMessage boxed className="sticky bottom-24 mt-2">{t.errors[error]}</ErrorMessage>
      ) : null}

      {/* Sticky footer — hidden when no items */}
      {items.length > 0 ? (
        <footer className="fixed right-0 bottom-0 left-0 bg-foreground px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] text-background">
          <dl className="mx-auto flex max-w-edit justify-between gap-4">
            {[
              [t.items.subtotal, subtotal],
              [`${t.items.tip} (${tipPercentage}%)`, tip],
              [t.items.total, total],
            ].map(([label, amount]) => (
              <div key={label}>
                <dt className="type-small text-bar-muted">{label}</dt>
                <dd className="type-receipt-strong">{formatCurrency(Number(amount), t.locale)}</dd>
              </div>
            ))}
          </dl>
        </footer>
      ) : null}
    </div>
  );
}
