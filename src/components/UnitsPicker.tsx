import { Minus, Plus, X } from 'lucide-react';
import { useState } from 'react';

import Given from '@/components/Given';
import Button from '@/components/ui/button';
import { type Dictionary } from '@/dictionaries/es';
import { cn } from '@/lib/utils';
import { type Assignment, type ViewItem, type ViewParticipant } from '@/types/index';
import { formatCurrency, partOf } from '@/utils/calculations';
import { givenOf, splitParts, unitsOf, withUnits } from '@/utils/split';
import { fill } from '@/utils/text';

interface UnitsPickerProps {
  item: ViewItem;
  /** After its discount. */
  cost: number;
  participants: ViewParticipant[];
  t: Dictionary;
  onAssign: (change: Partial<Assignment>) => void;
}

/** Two rows on the narrowest phone. More than these are only counted. */
const MOST_GLASSES = 24;
/** What fits beside the words, on the narrowest phone. */
const GLASSES_BESIDE = 6;
/** Two short names fit side by side on a 360px phone. The ring goes inside, or it covers the number. */
const round = 'h-12 w-11 justify-center rounded-full focus-visible:-outline-offset-3';

/** How many of an item's quantity each participant had, and what that costs them. */
export default function UnitsPicker({ item, cost, participants, t, onAssign }: UnitsPickerProps) {
  const [tapped, setTapped] = useState<string>();
  const { quantity } = item;
  const given = givenOf(item);
  const noneLeft = given >= quantity;
  const { of, outOf } = splitParts(item);

  function give(id: string, count: number) {
    setTapped(id);
    onAssign(withUnits(item, id, count));
  }

  return (
    <>
      <div className={cn('mb-3 flex min-h-7 items-center justify-between gap-x-3 gap-y-1', quantity > GLASSES_BESIDE && 'flex-wrap')}>
        {quantity <= MOST_GLASSES ? (
          <span aria-hidden className={cn('flex flex-wrap gap-1', quantity > GLASSES_BESIDE && 'basis-full')}>
            {Array.from({ length: quantity }, (_, i) => (
              <span
                key={`${i}${i < given}`}
                className={cn(
                  'h-5 w-4 rounded-t-xs rounded-b-md border-2',
                  i < given ? 'border-foreground bg-pink-soft' : 'border-dashed border-input bg-card',
                  tapped && i === given - 1 && 'motion-safe:animate-pop',
                )}
              />
            ))}
          </span>
        ) : null}
        <p className="type-small" role="status"><Given cost={cost} item={item} t={t} /></p>
      </div>
      <div aria-label={item.name} className="flex flex-wrap gap-2" role="group">
        {participants.map(({ participant_id: id, name }) => {
          const units = item.assignee_ids.includes(id) ? unitsOf(item, id) : 0;
          return (
            <div
              key={id}
              aria-label={`${name}: ${units}`}
              className={cn(
                // The paddings make up for the thicker border, so nothing moves when it is tapped
                'relative flex min-h-14 max-w-full items-center rounded-full transition-colors duration-150 ease-out',
                units > 0 ? 'border-2 border-foreground bg-pink-soft' : 'border border-input bg-card p-px',
                units === 0 && (noneLeft ? 'border-dashed bg-muted text-muted-foreground' : 'hover:bg-accent active:bg-accent'),
              )}
              role="group"
            >
              <Button
                aria-label={units > 1 ? fill(t.items.oneLess, { name, count: units }) : fill(t.participants.remove, { name })}
                className={cn(round, units === 0 && 'invisible')}
                variant="icon"
                onClick={(e) => {
                  if (units === 1) {
                    // This button goes away: the focus stays with the same participant
                    e.currentTarget.parentElement?.querySelector<HTMLElement>('button:last-child')?.focus({ preventScroll: true });
                  }
                  give(id, units - 1);
                }}
              >
                {units > 1 ? <Minus aria-hidden size={20} /> : <X aria-hidden size={20} />}
              </Button>
              <span className="grid min-w-0 place-items-center py-1 text-center leading-tight wrap-anywhere *:col-start-1 *:row-start-1">
                {/* As wide as it can get, so that no tap moves a plus from under the finger */}
                <span aria-hidden className="invisible">
                  <span className="type-label block">{name}{'\u00a0'}×{Math.max(quantity, units)}</span>
                  <span className="type-receipt block">{formatCurrency(cost, t.locale)}</span>
                </span>
                <span className={units === 0 ? '-ml-6 justify-self-start text-left' : undefined}>
                  <span className="type-label block">
                    {name}
                    {units > 0 ? <>{'\u00a0'}<span key={units} className={cn('inline-block', tapped === id && 'motion-safe:animate-pop')}>×{units}</span></> : null}
                  </span>
                  {units > 0 ? <span className="type-receipt block">{formatCurrency(partOf(cost, of.get(id) ?? BigInt(0), outOf), t.locale)}</span> : null}
                </span>
              </span>
              {/* With none of it, the whole chip is this button. Never `disabled`, which would lose the focus with the last one */}
              <Button
                aria-disabled={noneLeft}
                aria-label={fill(t.items.oneMore, { name, count: units })}
                className={cn(round, 'group hover:bg-transparent active:bg-transparent', units === 0 && 'after:absolute after:inset-0 after:rounded-full')}
                variant="icon"
                onClick={() => {
                  if (!noneLeft) {
                    give(id, units + 1);
                  }
                }}
              >
                <span
                  className={cn(
                    'grid size-9 place-items-center rounded-full',
                    units > 0 && (noneLeft
                      ? 'border border-dashed border-muted-foreground text-muted-foreground'
                      : 'bg-foreground text-background group-active:bg-muted-foreground'),
                  )}
                >
                  <Plus aria-hidden size={20} />
                </span>
              </Button>
            </div>
          );
        })}
      </div>
    </>
  );
}
