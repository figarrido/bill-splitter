import { CircleCheck } from 'lucide-react';

import { CopyDetails, PaymentLink } from '@/components/HowToPay';
import { type Dictionary } from '@/dictionaries/es';
import { cn } from '@/lib/utils';
import { type BillShares, type BillView, type ParticipantShare } from '@/types/index';
import { formatCurrency, isSettled, paidBack, stillOwed } from '@/utils/calculations';
import { fill } from '@/utils/text';

interface ShareBarProps {
  bill: BillView;
  shares: BillShares;
  picked?: ParticipantShare;
  t: Dictionary;
}

/** What the picked participant owes and to whom. With no amount to give, one line that says why. */
function summary({ bill, shares, picked, t }: ShareBarProps): { text: string; amount?: number; owes?: boolean; settled?: boolean } {
  if (!picked) {
    return { text: bill.participants.length > 0 ? t.view.pick : t.view.noParticipants };
  }
  const { participant: { participant_id: id, name }, share } = picked;
  const payer = bill.participants.find((p) => p.participant_id === bill.payer_id);
  if (payer?.participant_id === id) {
    const others = shares.participants.filter((other) => other !== picked);
    const owed = others.reduce((sum, other) => sum + stillOwed(other, id), 0);
    if (owed > 0) {
      return { text: fill(t.view.owed, { name }), amount: owed };
    }
    const settled = others.some((other) => isSettled(other, id));
    return { text: fill(settled ? t.view.owedAllBack : t.view.owedNothing, { name }), settled };
  }
  if (isSettled(picked, bill.payer_id)) {
    return { text: payer ? fill(t.view.settledWith, { payer: payer.name }) : t.view.settled, amount: paidBack(picked, bill.payer_id) ?? undefined, settled: true };
  }
  if (share === 0) {
    return { text: fill(t.view.owesNothing, { name }) };
  }
  return { text: payer ? fill(t.view.owes, { name, payer: payer.name }) : fill(t.view.share, { name }), amount: stillOwed(picked, bill.payer_id), owes: true };
}

/** Always at the bottom of the screen, and after the page's last line, which it never covers. */
export default function ShareBar(props: ShareBarProps) {
  const { text, amount, owes, settled } = summary(props);
  const details = owes ? props.bill.payment : undefined;
  const label = settled ? <><CircleCheck aria-hidden className="mr-1.5 inline align-text-bottom" size={20} />{text}</> : text;

  return (
    <footer className="sticky bottom-0 bg-foreground pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] text-background [--ring:var(--background)]">
      <div className="mx-auto max-w-content space-y-3 px-4">
        {/* The button goes under the amount only when both don't fit */}
        <div className="flex min-h-13 flex-wrap items-center gap-x-4 gap-y-2 max-[359px]:[&_button>svg]:hidden">
          <p aria-live="polite" className="min-w-min flex-1 basis-0 wrap-anywhere">
            {amount === undefined ? label : (
              <>
                <span className={cn('type-small block', !settled && 'text-bar-muted')}>{label}</span>
                {/* Its key makes it enter again */}
                <span key={props.picked?.participant.participant_id} className="type-share block whitespace-nowrap animate-in fade-in slide-in-from-bottom-2 duration-200 ease-out">
                  {formatCurrency(amount, props.t.locale)}
                </span>
              </>
            )}
          </p>
          {details ? <CopyDetails details={details} t={props.t.payment} /> : null}
        </div>
        {details ? <PaymentLink details={details} t={props.t.payment} /> : null}
      </div>
    </footer>
  );
}
