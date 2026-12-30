'use client';

import { useState } from 'react';

import ItemRow from '@/components/ItemRow';
import NewItemRow from '@/components/NewItemRow';
import { type Dictionary } from '@/dictionaries/es';
import { type BillState, type BillStore } from '@/lib/billStore';
import { type ItemAmounts } from '@/types/index';
import { fill } from '@/utils/text';

interface ItemListProps {
  bill: BillState;
  /** What each item costs, in the same order. */
  amounts: ItemAmounts[];
  store: BillStore;
  t: Dictionary;
}

/** The items as the paper has them, one row each, and the row for the next one. */
export default function ItemList({ bill, amounts, store, t }: ItemListProps) {
  const [openId, setOpenId] = useState<string>();
  const [raised, setRaised] = useState<{ id: string; text: string }>();

  function handleAdd(name: string, price: number) {
    const id = store.addItem(name, price);
    const item = store.getState().items.find((i) => i.item_id === id);
    setRaised(item && item.quantity > 1 ? { id, text: fill(t.items.raised, { name: item.name, count: item.quantity }) } : undefined);
  }

  return (
    <section>
      <div className="type-small flex items-end gap-2 text-muted-foreground">
        <h2 className="type-heading flex-1 text-foreground">{t.items.title}</h2>
        <span aria-hidden className="w-26 text-right">{t.items.price}</span>
        <span aria-hidden className="w-11 text-center">{t.items.quantity}</span>
      </div>
      <ul className="mt-2">
        {bill.items.map((item, i) => (
          <ItemRow
            key={item.item_id}
            discount={amounts[i].discount}
            errors={bill.errors}
            item={item}
            open={openId === item.item_id}
            raised={raised?.id === item.item_id}
            store={store}
            t={t}
            onToggle={() => { setOpenId(openId === item.item_id ? undefined : item.item_id); }}
          />
        ))}
        <NewItemRow t={t} onAdd={handleAdd} />
      </ul>
      <p className="type-small not-empty:mt-1" role="status">{raised?.text}</p>
    </section>
  );
}
