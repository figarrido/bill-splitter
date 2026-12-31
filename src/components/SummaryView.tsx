'use client';

import { ChevronUp, CircleCheck } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';

import { setSettled } from '@/actions/participant';
import BillHeader, { Wordmark } from '@/components/BillHeader';
import HowToPay from '@/components/HowToPay';
import LanguageSwitch from '@/components/LanguageSwitch';
import PageLink from '@/components/PageLink';
import PageShell from '@/components/PageShell';
import Receipt from '@/components/Receipt';
import SettleRow from '@/components/SettleRow';
import ShareBar from '@/components/ShareBar';
import { buttonVariants } from '@/components/ui/button';
import Chip from '@/components/ui/chip';
import { type Dictionary } from '@/dictionaries/es';
import { type BillView, type ParticipantShare } from '@/types/index';
import { calculateShares, isSettled } from '@/utils/calculations';

interface SummaryViewProps {
  bill: BillView;
  code: string;
  t: Dictionary;
}

/** What the view link shows: the names, the bill as a receipt, and the picked participant's share in the bar. */
export default function SummaryView({ bill: saved, code, t }: SummaryViewProps) {
  const router = useRouter();
  /** What was marked here: it shows at once and is saved behind. */
  const [marked, setMarked] = useState<Partial<Record<string, number | null>>>({});
  const [failedId, setFailedId] = useState<string>();
  const [hops, setHops] = useState(false);
  const bill = useMemo(() => ({
    ...saved,
    participants: saved.participants.map((p) => ({ ...p, settled_amount: marked[p.participant_id] === undefined ? p.settled_amount : marked[p.participant_id] })),
  }), [saved, marked]);
  const shares = useMemo(() => calculateShares(bill), [bill]);
  // In the address, so that a reload or a link to one friend keeps it: by id, because logs keep addresses
  const pickedId = useSearchParams().get('p');
  const picked = shares.participants.find(({ participant }) => participant.participant_id === pickedId);

  function pick(e: React.MouseEvent, id?: string) {
    e.preventDefault();
    window.history.replaceState(null, '', id ? `?p=${id}` : window.location.pathname);
  }

  const payer = bill.participants.find((p) => p.participant_id === bill.payer_id);

  async function settle({ participant: { participant_id: id, settled_amount: before = null }, share }: ParticipantShare, settled: boolean) {
    const amount = settled ? share : null;
    setFailedId(undefined);
    if (settled) {
      setHops(true);
    }
    setMarked((all) => ({ ...all, [id]: amount }));
    // A lost connection throws
    const result = await setSettled(id, amount).catch(() => ({ ok: false }));
    if (result.ok) {
      // So that Back finds it too
      router.refresh();
    } else {
      setMarked((all) => ({ ...all, [id]: before }));
      setFailedId(id);
    }
  }

  const namesRef = useRef<HTMLFormElement>(null);
  const [namesInSight, setNamesInSight] = useState(true);
  useEffect(() => {
    if (!namesRef.current) {
      return;
    }
    const observer = new IntersectionObserver(([entry]) => { setNamesInSight(entry.isIntersecting); });
    observer.observe(namesRef.current);
    return () => { observer.disconnect(); };
  }, []);

  function backToNames() {
    namesRef.current?.scrollIntoView({ block: 'end' });
    namesRef.current?.querySelector<HTMLElement>('[aria-pressed=true]')?.focus({ preventScroll: true });
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <PageShell className="min-h-0 flex-1 pt-4">
        <BillHeader
          hops={hops}
          logo={<PageLink className="flex min-h-11 min-w-0 items-center" href="/"><Wordmark /></PageLink>}
          onHopped={() => { setHops(false); }}
        >
          {bill.is_organizer ? (
            <PageLink className={buttonVariants({ variant: 'link', className: 'ml-auto shrink-0' })} href={`/b/${code}/edit`}>{t.view.edit}</PageLink>
          ) : null}
        </BillHeader>

        {bill.participants.length > 0 ? (
          // A form, so that a name can be picked before the page's JavaScript is there
          <form ref={namesRef} aria-label={t.view.participants} className="mt-4 flex scroll-mt-4 flex-wrap gap-2">
            <Chip pressed={!picked} type="submit" onClick={(e) => { pick(e); }}>{t.view.everyone}</Chip>
            {shares.participants.map((part) => {
              const { participant_id: id, name } = part.participant;
              return (
                <Chip key={id} className="inline-flex items-center gap-2 text-left" name="p" pressed={part === picked} type="submit" value={id} onClick={(e) => { pick(e, id); }}>
                  {name}
                  {isSettled(part, bill.payer_id) ? <><CircleCheck aria-hidden className="shrink-0" size={20} /> <span className="sr-only">{t.view.settled}</span></> : null}
                </Chip>
              );
            })}
          </form>
        ) : null}

        {bill.is_organizer && picked && picked.participant.participant_id !== bill.payer_id && (picked.share > 0 || isSettled(picked, bill.payer_id)) ? (
          <SettleRow
            failed={failedId === picked.participant.participant_id}
            name={picked.participant.name}
            settled={isSettled(picked, bill.payer_id)}
            t={t}
            onSettle={(settled) => { void settle(picked, settled); }}
          />
        ) : null}

        <Receipt bill={bill} picked={picked} shares={shares} t={t} />
        {payer && bill.payment ? <HowToPay details={bill.payment} payer={payer.name} t={t.payment} /> : null}
        <LanguageSwitch t={t} />
      </PageShell>

      {namesInSight ? null : (
        <div className="fixed inset-x-0 top-0 border-b bg-background py-2 text-center">
          <Chip
            aria-label={picked ? `${t.view.pickOther}: ${picked.participant.name}` : undefined}
            aria-pressed={undefined}
            className="inline-flex max-w-[calc(100%-2rem)] items-center gap-2"
            pressed={picked !== undefined}
            onClick={backToNames}
          >
            <span className="truncate">{picked?.participant.name ?? t.view.pickName}</span>
            <ChevronUp aria-hidden className="shrink-0" size={20} />
          </Chip>
        </div>
      )}

      <ShareBar bill={bill} picked={picked} shares={shares} t={t} />
    </div>
  );
}
