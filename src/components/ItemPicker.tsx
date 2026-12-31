'use client';

import { useState } from 'react';

import FieldError from '@/components/FieldError';
import PortionsPicker from '@/components/PortionsPicker';
import SharedBy from '@/components/SharedBy';
import Button from '@/components/ui/button';
import UnitsPicker from '@/components/UnitsPicker';
import { type Dictionary } from '@/dictionaries/es';
import { type Assignment, type ErrorCode, type Split, type ViewItem, type ViewParticipant } from '@/types/index';
import { formatCurrency, partOf } from '@/utils/calculations';
import { splitOf, switchTo } from '@/utils/split';
import { fill } from '@/utils/text';

interface ItemPickerProps {
  item: ViewItem;
  /** After its discount. */
  cost: number;
  participants: ViewParticipant[];
  error?: ErrorCode;
  t: Dictionary;
  onToggle: (participantId: string) => void;
  onAssign: (change: Partial<Assignment>) => void;
  onRetry: () => void;
}

/** Each portion is a block with everybody in it: past these, a list nobody reads. "Cada uno lo suyo" is for those. */
const MOST_PORTIONS = 6;

/** An item and everyone who may have had it: one tap each. Only when asked, how many each had, or each portion apart. */
export default function ItemPicker({ item, cost, participants, error, t, onToggle, onAssign, onRetry }: ItemPickerProps) {
  const { name, quantity } = item;
  const split = splitOf(item);
  // eslint-disable-next-line react/hook-use-state -- asked once: going back to equal parts must not move what is under the finger
  const [hasWays] = useState(quantity > 1 || split !== 'equal');
  /** What each way had, until something changes: looking at another way loses nothing. */
  const [before, setBefore] = useState<Partial<Record<Split, Assignment>>>({});

  function goTo(next: Split) {
    if (next !== split) {
      const { assignee_ids, units, portions } = item;
      setBefore({ ...before, [split]: { split, assignee_ids, units, portions } });
      onAssign(before[next] ?? switchTo(item, next));
    }
  }
  function assign(change: Partial<Assignment>) {
    setBefore({});
    onAssign(change);
  }

  return (
    <li className="border-t border-dashed border-input py-4 first:border-t-0 first:pt-0">
      <div className="flex justify-between gap-4">
        <h3 className="type-receipt-strong min-w-0 wrap-anywhere">{quantity > 1 ? `${quantity} ` : ''}{name}</h3>
        <p className="type-receipt-strong shrink-0 text-right">
          {formatCurrency(cost, t.locale)}
          {cost < item.price * quantity ? <span className="type-small block text-muted-foreground">{t.discount.applied}</span> : null}
        </p>
      </div>
      {hasWays && split !== 'portions' ? (
        <div aria-label={fill(t.items.ways, { name })} className="mt-3 grid grid-cols-2 rounded-lg border border-input bg-card p-1" role="group">
          {([['equal', t.items.equalParts], ['units', t.items.eachTheirOwn]] as const).map(([way, label]) => (
            <button
              key={way}
              aria-pressed={split === way}
              className="type-label min-h-11 rounded-md px-1 transition-colors duration-150 ease-out hover:bg-accent aria-pressed:bg-foreground aria-pressed:text-background"
              type="button"
              onClick={() => { goTo(way); }}
            >
              {label}
            </button>
          ))}
        </div>
      ) : null}
      <div className="mt-3">
        {split === 'equal' ? (
          <SharedBy
            each={partOf(cost, BigInt(1), BigInt(item.assignee_ids.length || 1))}
            ids={item.assignee_ids}
            label={name}
            participants={participants}
            t={t}
            onToggle={(id) => {
              setBefore({});
              onToggle(id);
            }}
          />
        ) : null}
        {split === 'units' ? <UnitsPicker cost={cost} item={item} participants={participants} t={t} onAssign={assign} /> : null}
        {split === 'portions' ? <PortionsPicker cost={cost} item={item} participants={participants} t={t} onAssign={assign} /> : null}
      </div>
      <FieldError className="mt-1" error={error} t={t} onRetry={onRetry} />
      {split === 'portions' || (quantity > 1 && quantity <= MOST_PORTIONS) ? (
        <Button aria-label={`${split === 'portions' ? t.items.together : t.items.separate}: ${name}`} className="type-small mt-2" variant="link" onClick={() => { goTo(split === 'portions' ? 'equal' : 'portions'); }}>
          {split === 'portions' ? t.items.together : t.items.separate}
        </Button>
      ) : null}
    </li>
  );
}
