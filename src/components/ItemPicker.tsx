'use client';

import { Check, Minus, Plus, TriangleAlert, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import FieldError from '@/components/FieldError';
import Button from '@/components/ui/button';
import Chip from '@/components/ui/chip';
import { type Dictionary } from '@/dictionaries/es';
import { cn } from '@/lib/utils';
import { type ErrorCode, type Units, type ViewItem, type ViewParticipant } from '@/types/index';
import { formatCurrency, unitsOf } from '@/utils/calculations';
import { fill, plural } from '@/utils/text';

interface ItemPickerProps {
  item: ViewItem;
  /** After its discount. */
  cost: number;
  participants: ViewParticipant[];
  error?: ErrorCode;
  t: Dictionary;
  onToggle: (participantId: string) => void;
  onSetUnits: (units: Units) => void;
  onRetry: () => void;
}

/** 48px in both directions, border included; the ring goes inside, or it covers the number. */
const unitButton = '-my-0.5 size-12 rounded-full focus-visible:-outline-offset-3';

/** An item and everyone who may have had it: one tap each. Only when asked, how many each had. */
export default function ItemPicker({ item, cost, participants, error, t, onToggle, onSetUnits, onRetry }: ItemPickerProps) {
  const count = item.assignee_ids.length;
  const [asked, setAsked] = useState(false);
  const uneven = asked || Object.keys(item.units ?? {}).length > 0;
  const chipsRef = useRef<HTMLDivElement>(null);

  /** With units, a tap turns the chip into another control: the focus stays on that participant. */
  function toggle(id: string, index: number) {
    flushSync(() => { onToggle(id); });
    if (uneven) {
      const now = chipsRef.current?.children[index];
      (now?.querySelector<HTMLElement>('button:last-child') ?? (now as HTMLElement | undefined))?.focus();
    }
  }
  function setUnits(id: string, units: number) {
    // Back at one each, the controls stay under the finger
    setAsked(true);
    onSetUnits({ ...item.units, [id]: units });
  }

  return (
    <li className="border-t border-dashed border-input py-4 first:border-t-0 first:pt-0">
      <div className="type-receipt-strong flex justify-between gap-4">
        <h3 className="min-w-0 wrap-anywhere">{item.quantity > 1 ? `${item.quantity} ` : ''}{item.name}</h3>
        <span>{formatCurrency(cost, t.locale)}</span>
      </div>
      {/* Always this high, so that the first taps don't move the chips under the finger */}
      <div className="-mt-2 flex min-h-11 items-center justify-between gap-4">
        <p className="type-small flex items-center gap-1">
          {count === 0 ? <TriangleAlert aria-hidden size={20} /> : null}
          {count === 0 ? t.items.unassigned : <span className="text-muted-foreground">{plural(t.locale, count, t.items.between)}</span>}
          {cost < item.price * item.quantity ? <span className="text-muted-foreground">· {t.discount.applied}</span> : null}
        </p>
        {count > 1 || uneven ? (
          <Button
            className="type-small"
            variant="link"
            onClick={() => {
              setAsked(!uneven);
              if (uneven) {
                onSetUnits({});
              }
            }}
          >
            {uneven ? t.items.even : t.items.uneven}
          </Button>
        ) : null}
      </div>
      <div ref={chipsRef} aria-label={item.name} className="flex flex-wrap gap-2" role="group">
        {participants.map(({ participant_id: id, name }, index) => {
          const has = item.assignee_ids.includes(id);
          const units = unitsOf(item, id);
          if (has && uneven) {
            return (
              <div key={id} aria-label={`${name}: ${units}`} className="type-label flex max-w-full items-center rounded-full border-2 border-foreground bg-pink-soft" role="group">
                <Button
                  aria-label={fill(units > 1 ? t.items.oneLess : t.participants.remove, { name })}
                  className={cn(unitButton, '-ml-0.5')}
                  variant="icon"
                  onClick={() => {
                    if (units > 1) {
                      setUnits(id, units - 1);
                    } else {
                      toggle(id, index);
                    }
                  }}
                >
                  {units > 1 ? <Minus aria-hidden size={20} /> : <X aria-hidden size={20} />}
                </Button>
                <span aria-live="polite" className="min-w-0 py-1 wrap-anywhere">{name}{'\u00a0'}×{units}</span>
                <Button aria-label={fill(t.items.oneMore, { name })} className={cn(unitButton, '-mr-0.5')} variant="icon" onClick={() => { setUnits(id, units + 1); }}>
                  <Plus aria-hidden size={20} />
                </Button>
              </div>
            );
          }
          const Icon = has ? Check : Plus;
          return (
            <Chip key={id} className="flex items-center gap-2 text-left" pressed={has} onClick={() => { toggle(id, index); }}>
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
