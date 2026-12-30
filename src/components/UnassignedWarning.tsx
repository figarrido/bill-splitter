import { Warning } from '@/components/ui/message';
import { type Dictionary } from '@/dictionaries/es';
import { type BillShares } from '@/types/index';
import { formatCurrency } from '@/utils/calculations';
import { fill, plural } from '@/utils/text';

/** How many items nobody has claimed, and how much is in nobody's share because of them. */
export default function UnassignedWarning({ unassigned: { count, amount }, className, t }: { unassigned: BillShares['unassigned']; className?: string; t: Dictionary }) {
  if (count === 0) {
    return null;
  }
  return (
    <Warning className={className}>
      {plural(t.locale, count, t.view.unassigned)}
      {amount > 0 ? ` ${fill(t.view.pending, { amount: formatCurrency(amount, t.locale) })}` : null}
    </Warning>
  );
}
