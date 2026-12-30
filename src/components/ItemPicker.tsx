'use client';

import { Check, Plus, TriangleAlert } from 'lucide-react';

import FieldError from '@/components/FieldError';
import Chip from '@/components/ui/chip';
import { type Dictionary } from '@/dictionaries/es';
import { type ErrorCode, type ViewItem, type ViewParticipant } from '@/types/index';
import { formatCurrency } from '@/utils/calculations';
import { plural } from '@/utils/text';

interface ItemPickerProps {
  item: ViewItem;
  participants: ViewParticipant[];
  error?: ErrorCode;
  t: Dictionary;
  onToggle: (participantId: string) => void;
  onRetry: () => void;
}

/** An item and everyone who may have had it: one tap each. */
export default function ItemPicker({ item, participants, error, t, onToggle, onRetry }: ItemPickerProps) {
  const count = item.assignee_ids.length;

  return (
    <li className="border-t border-dashed border-input py-4 first:border-t-0 first:pt-0">
      <div className="type-receipt-strong flex justify-between gap-4">
        <h3 className="min-w-0 wrap-anywhere">{item.quantity > 1 ? `${item.quantity} ` : ''}{item.name}</h3>
        <span>{formatCurrency(item.price * item.quantity, t.locale)}</span>
      </div>
      {/* Always one line, so that the first tap doesn't move the chips under the finger */}
      <p className="type-small flex min-h-5 items-center gap-1">
        {count === 0 ? <TriangleAlert aria-hidden size={20} /> : null}
        {count === 0 ? t.items.unassigned : <span className="text-muted-foreground">{plural(t.locale, count, t.items.between)}</span>}
      </p>
      <div aria-label={item.name} className="mt-2 flex flex-wrap gap-2" role="group">
        {participants.map(({ participant_id: id, name }) => {
          const has = item.assignee_ids.includes(id);
          const Icon = has ? Check : Plus;
          return (
            <Chip key={id} className="flex items-center gap-2 text-left" pressed={has} onClick={() => { onToggle(id); }}>
              <Icon aria-hidden className="shrink-0" size={20} />
              <span className="min-w-0">{name}</span>
            </Chip>
          );
        })}
      </div>
      <FieldError className="mt-1" error={error} t={t} onRetry={onRetry} />
    </li>
  );
}
