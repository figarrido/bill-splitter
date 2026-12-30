'use client';

import ItemPicker from '@/components/ItemPicker';
import Button from '@/components/ui/button';
import { type Dictionary } from '@/dictionaries/es';
import { type BillState, type BillStore } from '@/lib/billStore';
import { type ItemAmounts } from '@/types/index';

interface AssignListProps {
  bill: BillState;
  /** What each item costs, in the same order. */
  amounts: ItemAmounts[];
  store: BillStore;
  t: Dictionary;
  /** Goes to write down what is missing: the participants or the items. */
  onWrite: (what: 'participants' | 'items') => void;
}

/** Who had each item. */
export default function AssignList({ bill, amounts, store, t, onWrite }: AssignListProps) {
  const missing = bill.participants.length === 0 ? 'participants' : bill.items.length === 0 ? 'items' : undefined;

  if (missing) {
    const people = missing === 'participants';
    return (
      <section className="space-y-2">
        <h2 className="type-heading">{people ? t.editor.noParticipants : t.editor.noItems}</h2>
        <p>{people ? t.editor.noParticipantsHint : t.editor.noItemsHint}</p>
        <Button className="mt-2" onClick={() => { onWrite(missing); }}>{people ? t.editor.addParticipants : t.editor.addItems}</Button>
      </section>
    );
  }

  return (
    <section>
      <h2 className="sr-only">{t.editor.assign}</h2>
      <ul>
        {bill.items.map((item, i) => (
          <ItemPicker
            key={item.item_id}
            cost={amounts[i].cost}
            error={bill.errors[`${item.item_id}.assignee_ids`] ?? bill.errors[`${item.item_id}.name`]}
            item={item}
            participants={bill.participants}
            t={t}
            onRetry={store.retry}
            onSetUnits={(units) => { store.setUnits(item.item_id, units); }}
            onToggle={(participantId) => { store.toggleAssignee(item.item_id, participantId); }}
          />
        ))}
      </ul>
    </section>
  );
}
