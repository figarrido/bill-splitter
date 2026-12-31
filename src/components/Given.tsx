import { Check, TriangleAlert } from 'lucide-react';

import { type Dictionary } from '@/dictionaries/es';
import { type ViewItem } from '@/types/index';
import { formatCurrency, partOf } from '@/utils/calculations';
import { givenOf } from '@/utils/split';
import { fill, plural } from '@/utils/text';

const amber = 'rounded-lg bg-warning px-2 py-0.5 text-warning-foreground';

/** Says so when more of an item was given out than there is: its quantity was lowered afterwards. */
export function TooMany({ item, t, children }: { item: ViewItem; t: Dictionary; children?: React.ReactNode }) {
  const given = givenOf(item);
  if (given <= item.quantity) {
    return null;
  }
  return (
    <span className={`${amber} inline-flex items-start gap-1`}>
      <TriangleAlert aria-hidden className="shrink-0" size={20} />
      <span>{fill(plural(t.locale, given - item.quantity, t.items.tooMany), { given, quantity: item.quantity })}{children}</span>
    </span>
  );
}

/** What is left of an item to give out, and what it costs. */
export default function Given({ item, cost, t }: { item: ViewItem; cost: number; t: Dictionary }) {
  const left = item.quantity - givenOf(item);
  if (left < 0) {
    return <TooMany item={item} t={t} />;
  }
  if (left === 0) {
    return <span className="flex items-center gap-1"><Check aria-hidden size={20} />{t.items.allGiven}</span>;
  }
  return <span className={amber}>{plural(t.locale, left, t.items.left)} · {formatCurrency(partOf(cost, BigInt(left), BigInt(item.quantity)), t.locale)}</span>;
}
