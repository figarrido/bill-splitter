import { type Dictionary } from '@/dictionaries/es';
import { type BillShares, type BillView, type ParticipantShare } from '@/types/index';
import { formatCurrency } from '@/utils/calculations';
import { fill } from '@/utils/text';

interface ShareBarProps {
  bill: BillView;
  shares: BillShares;
  picked?: ParticipantShare;
  t: Dictionary;
}

/** What the picked participant owes and to whom. With no amount to give, one line that says why. */
function summary({ bill, shares, picked, t }: ShareBarProps): { text: string; amount?: number } {
  if (!picked) {
    return { text: bill.participants.length > 0 ? t.view.pick : t.view.noParticipants };
  }
  const { participant: { participant_id: id, name }, share } = picked;
  const payer = bill.participants.find((p) => p.participant_id === bill.payer_id);
  if (payer?.participant_id === id) {
    const owed = shares.participants.reduce((sum, other) => (other === picked ? sum : sum + other.share), 0);
    return owed > 0 ? { text: fill(t.view.owed, { name }), amount: owed } : { text: fill(t.view.owedNothing, { name }) };
  }
  if (share === 0) {
    return { text: fill(t.view.owesNothing, { name }) };
  }
  return { text: payer ? fill(t.view.owes, { name, payer: payer.name }) : fill(t.view.share, { name }), amount: share };
}

/** Always at the bottom of the screen, and after the page's last line, which it never covers. */
export default function ShareBar(props: ShareBarProps) {
  const { text, amount } = summary(props);

  return (
    <footer className="sticky bottom-0 bg-foreground pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] text-background [--ring:var(--background)]">
      <div className="mx-auto flex min-h-13 max-w-content items-center justify-between gap-4 px-4">
        <p aria-live="polite" className="min-w-0 wrap-anywhere">
          {amount === undefined ? text : (
            <>
              <span className="type-small block text-bar-muted">{text}</span>
              {/* Its key makes it enter again */}
              <span key={props.picked?.participant.participant_id} className="type-share block animate-in fade-in slide-in-from-bottom-2 duration-200 ease-out">
                {formatCurrency(amount, props.t.locale)}
              </span>
            </>
          )}
        </p>
      </div>
    </footer>
  );
}
