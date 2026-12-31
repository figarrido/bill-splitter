import { useState } from 'react';

import Given from '@/components/Given';
import SharedBy from '@/components/SharedBy';
import { type Dictionary } from '@/dictionaries/es';
import { type Assignment, type ViewItem, type ViewParticipant } from '@/types/index';
import { formatCurrency, partOf } from '@/utils/calculations';
import { givenOf, portionsOf, togglePortion } from '@/utils/split';
import { fill } from '@/utils/text';

interface PortionsPickerProps {
  item: ViewItem;
  /** After its discount. */
  cost: number;
  participants: ViewParticipant[];
  t: Dictionary;
  onAssign: (change: Partial<Assignment>) => void;
}

/** Each portion of an item with its own people, for groups that shared different ones. */
export default function PortionsPicker({ item, cost, participants, t, onAssign }: PortionsPickerProps) {
  const portions = portionsOf(item);
  // With too many, one that is left with nobody stops counting but stays here, or the next would come under the finger
  // eslint-disable-next-line react/hook-use-state -- how it was when it opened
  const [first] = useState({ portions, tooMany: givenOf(item) > item.quantity });
  const numbers = [...new Set([...first.portions, ...portions].map((portion) => portion.number))].sort((a, b) => a - b);

  return (
    <>
      {first.tooMany ? <p className="type-small mb-3 min-h-7" role="status"><Given cost={cost} item={item} t={t} /></p> : null}
      <ol className="space-y-4 border-l-4 border-pink-soft pl-3">
        {numbers.map((number) => {
          const index = portions.findIndex((portion) => portion.number === number);
          const spare = index < 0;
          const ids = spare ? [] : portions[index].ids;
          const title = spare ? t.items.sparePortion : fill(t.items.portion, { number: index + 1, count: portions.length });
          return (
            <li key={number}>
              <div className="flex justify-between gap-4">
                <h4 className="type-label">{title}</h4>
                {spare ? null : <span className="type-receipt">{formatCurrency(partOf(cost, BigInt(1), BigInt(portions.length)), t.locale)}</span>}
              </div>
              <SharedBy
                each={partOf(cost, BigInt(1), BigInt(portions.length * (ids.length || 1)))}
                ids={ids}
                label={`${item.name}, ${title}`}
                participants={participants}
                spare={spare ? t.items.spareHint : undefined}
                t={t}
                onToggle={(id) => { onAssign(togglePortion(item, id, number)); }}
              />
            </li>
          );
        })}
      </ol>
    </>
  );
}
