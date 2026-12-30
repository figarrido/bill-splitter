import { ChevronRight } from 'lucide-react';

import PageLink from '@/components/PageLink';
import RetryButton from '@/components/RetryButton';
import { ErrorMessage } from '@/components/ui/message';
import { type Dictionary } from '@/dictionaries/es';
import { type ActionResult, type Bill } from '@/types/index';
import { formatDate } from '@/utils/text';

export function NoBills({ t }: { t: Dictionary }) {
  return (
    <div className="mt-6 space-y-2 text-center">
      <h2 className="type-heading text-balance">{t.home.empty}</h2>
      <p className="text-balance">{t.home.emptyHint}</p>
    </div>
  );
}

/** The bills this organizer has, or why they are not here. */
export default function MyBills({ bills, t }: { bills: ActionResult<Bill[]>; t: Dictionary }) {
  if (!bills.ok) {
    return (
      <div className="mt-8 space-y-4">
        <ErrorMessage boxed>{t.home.loadFailed}</ErrorMessage>
        <RetryButton t={t.loading} />
      </div>
    );
  }
  return (
    <section aria-labelledby="your-bills" className="mt-8">
      <h2 className="type-heading mb-3" id="your-bills">{t.home.yourBills}</h2>
      <ul className="divide-y divide-border rounded-lg border border-input bg-card">
        {bills.data.map((bill) => (
          <li key={bill.bill_id} className="group">
            <PageLink
              className="flex items-center gap-1 px-4 py-3 transition-colors duration-150 ease-out group-first:rounded-t-lg group-last:rounded-b-lg hover:bg-accent active:bg-accent has-data-pending:bg-accent"
              href={`/b/${bill.code}/edit`}
            >
              <span className="min-w-0 flex-1">
                <span className="type-label line-clamp-3 wrap-anywhere">{bill.name}</span>
                <span className="type-small block text-muted-foreground">{formatDate(bill.created_at, t.locale)}</span>
              </span>
              <ChevronRight aria-hidden className="shrink-0" size={20} />
            </PageLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
