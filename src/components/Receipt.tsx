import { TriangleAlert } from 'lucide-react';

import UnassignedWarning from '@/components/UnassignedWarning';
import { type Dictionary } from '@/dictionaries/es';
import { cn } from '@/lib/utils';
import { type BillShares, type BillView, type ItemAmounts, type ParticipantShare, type ViewItem } from '@/types/index';
import { formatCurrency, paidBack, stillOwed } from '@/utils/calculations';
import { givenOf, portionsOf, splitOf, unitsOf } from '@/utils/split';
import { fill, formatDate, plural } from '@/utils/text';

interface ReceiptProps {
  bill: BillView;
  shares: BillShares;
  /** Whose part it shows; nobody's shows the whole bill. */
  picked?: ParticipantShare;
  t: Dictionary;
}

const RULE = 'border-t border-dashed border-input';

export default function Receipt({ bill, shares, picked, t }: ReceiptProps) {
  const money = (amount: number) => formatCurrency(amount, t.locale);
  const { subtotal, itemDiscounts, billDiscount, tip } = picked ?? shares;
  const paid = picked ? paidBack(picked, bill.payer_id) : null;
  const missing = picked ? stillOwed(picked, bill.payer_id) : 0;
  const payer = bill.participants.find((p) => p.participant_id === bill.payer_id);

  return (
    <article className="torn mt-4 bg-card p-4 pb-8">
      <header className="pt-2 pb-4 text-center">
        <h1 className="type-title wrap-anywhere">{bill.name}</h1>
        {bill.created_at ? <p className="type-small mt-1 text-muted-foreground">{formatDate(bill.created_at, t.locale)}</p> : null}
      </header>
      <UnassignedWarning className="mb-4" t={t} unassigned={shares.unassigned} />

      <ul className={cn(RULE, 'space-y-1 py-2')}>
        {bill.items.length === 0 ? <li className="py-2 text-center text-muted-foreground">{t.view.noItems}</li> : null}
        {bill.items.map((item, i) => (
          <Row
            key={item.item_id}
            amounts={shares.items[i]}
            dimmed={picked !== undefined}
            item={item}
            mine={picked?.items.find(({ item_id }) => item_id === item.item_id)}
            participants={bill.participants}
            t={t}
          />
        ))}
      </ul>

      <dl className={cn(RULE, 'type-receipt space-y-2 pt-4')}>
        <Line amount={money(subtotal - itemDiscounts)} label={picked ? fill(t.view.had, { name: picked.participant.name }) : t.view.consumed} />
        {billDiscount > 0 ? <Line amount={`−${money(billDiscount)}`} label={t.view.discount} /> : null}
        {bill.tip_percentage > 0 ? (
          <Line amount={money(tip)} label={fill(t.view.tip, { percentage: bill.tip_percentage })} note={shares.itemDiscounts + shares.billDiscount > 0 ? t.view.beforeDiscounts : undefined} />
        ) : null}
        <Line amount={money(picked?.share ?? shares.total)} className="type-receipt-strong" label={t.view.total} />
        {picked && paid !== null && paid !== picked.share ? (
          <>
            <Line amount={`−${money(paid)}`} label={t.view.paidBack} />
            <Line amount={money(missing || paid - picked.share)} className="type-receipt-strong" label={missing > 0 ? t.view.missing : t.view.paidTooMuch} />
          </>
        ) : null}
      </dl>
      {payer && !picked ? <p className="type-small mt-4 text-center wrap-anywhere">{fill(t.view.paid, { name: payer.name })}</p> : null}
    </article>
  );
}

function Line({ label, note, amount, className }: { label: string; note?: string; amount: string; className?: string }) {
  return (
    <div className={cn('flex justify-between gap-4', className)}>
      <dt className="min-w-0 wrap-anywhere">
        {label}
        {note ? <span className="type-small block text-muted-foreground">{note}</span> : null}
      </dt>
      <dd className="shrink-0">{amount}</dd>
    </div>
  );
}

interface RowProps {
  item: ViewItem;
  amounts: ItemAmounts;
  /** The picked participant's part, when they had some. */
  mine?: ItemAmounts;
  /** Somebody is picked: what they didn't have steps back. */
  dimmed: boolean;
  participants: BillView['participants'];
  t: Dictionary;
}

function Row({ item, amounts, mine, dimmed, participants, t }: RowProps) {
  const money = (amount: number) => formatCurrency(amount, t.locale);
  const note = mine
    ? fill(t.view.of, { amount: money(amounts.cost) })
    : amounts.discount > 0
      ? fill(t.view.withDiscount, { discount: item.discount_percentage ? `${item.discount_percentage}%` : money(amounts.discount) })
      : null;

  return (
    <li className={cn('-mx-2 rounded-sm px-2 py-1.5 transition-colors duration-150 ease-out', mine ? 'bg-accent' : dimmed && 'text-muted-foreground')}>
      <p className={cn('flex gap-2', mine ? 'type-receipt-strong' : 'type-receipt')}>
        <span>{item.quantity}</span>
        <span className="min-w-0 flex-1 wrap-anywhere">{item.name}</span>
        <span className="shrink-0">{money(mine ? mine.cost : amounts.cost)}</span>
      </p>
      <p className="type-small flex justify-between gap-4 text-muted-foreground">
        <span className="min-w-0 wrap-anywhere"><Assignees item={item} participants={participants} t={t} /></span>
        {note ? <span className="shrink-0">{note}</span> : null}
      </p>
    </li>
  );
}

/** Who had an item: "Diego ×2, Javi", or who shared each one when it was separated by groups. */
function Assignees({ item, participants, t }: Pick<RowProps, 'item' | 'participants' | 't'>) {
  const namesOf = (ids: string[]) => participants.filter((p) => ids.includes(p.participant_id)).map((p) => p.name).join(', ');
  const had = participants.filter((p) => item.assignee_ids.includes(p.participant_id)).map(({ participant_id: id, name }) => ({ name, units: unitsOf(item, id) }));
  if (had.length === 0) {
    // With nobody on the bill, the bar has already said it
    return participants.length > 0 ? <Unassigned>{t.items.unassigned}</Unassigned> : null;
  }
  if (splitOf(item) === 'portions') {
    return portionsOf(item).map(({ number, ids }, i, { length: count }) => (
      <span key={number} className="block">
        {fill(t.items.portion, { number: i + 1, count })}: {ids.length > 0 ? namesOf(ids) : <Unassigned>{t.items.unassigned}</Unassigned>}
      </span>
    ));
  }
  const left = item.quantity - givenOf(item);
  if (had.length > 1 && had.length === participants.length && left <= 0 && had.every(({ units }) => units === 1)) {
    return t.view.everyone;
  }
  return (
    <>
      {/* A no-break space keeps a name and its ×2 together */}
      {had.map(({ name, units }) => (units === 1 ? name : `${name}\u00a0×${units}`)).join(', ')}
      {left > 0 ? <span className="block"><Unassigned>{plural(t.locale, left, t.items.left)}</Unassigned></span> : null}
    </>
  );
}

const Unassigned = ({ children }: { children: React.ReactNode }) => <span className="inline-flex items-center gap-1 align-top"><TriangleAlert aria-hidden size={20} />{children}</span>;
