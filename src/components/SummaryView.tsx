'use client';

import { ChevronUp } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';

import BillHeader, { Wordmark } from '@/components/BillHeader';
import HowToPay from '@/components/HowToPay';
import LanguageSwitch from '@/components/LanguageSwitch';
import PageLink from '@/components/PageLink';
import PageShell from '@/components/PageShell';
import Receipt from '@/components/Receipt';
import ShareBar from '@/components/ShareBar';
import { buttonVariants } from '@/components/ui/button';
import Chip from '@/components/ui/chip';
import { type Dictionary } from '@/dictionaries/es';
import { type BillView } from '@/types/index';
import { calculateShares } from '@/utils/calculations';

interface SummaryViewProps {
  bill: BillView;
  code: string;
  t: Dictionary;
}

/** What the view link shows: the names, the bill as a receipt, and the picked participant's share in the bar. */
export default function SummaryView({ bill, code, t }: SummaryViewProps) {
  const shares = useMemo(() => calculateShares(bill), [bill]);
  // In the address, so that a reload or a link to one friend keeps it: by id, because logs keep addresses
  const pickedId = useSearchParams().get('p');
  const picked = shares.participants.find(({ participant }) => participant.participant_id === pickedId);

  function pick(e: React.MouseEvent, id?: string) {
    e.preventDefault();
    window.history.replaceState(null, '', id ? `?p=${id}` : window.location.pathname);
  }

  const payer = bill.participants.find((p) => p.participant_id === bill.payer_id);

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
        <BillHeader logo={<PageLink className="flex min-h-11 min-w-0 items-center" href="/"><Wordmark /></PageLink>}>
          {bill.is_organizer ? (
            <PageLink className={buttonVariants({ variant: 'link', className: 'ml-auto shrink-0' })} href={`/b/${code}/edit`}>{t.view.edit}</PageLink>
          ) : null}
        </BillHeader>

        {bill.participants.length > 0 ? (
          // A form, so that a name can be picked before the page's JavaScript is there
          <form ref={namesRef} aria-label={t.view.participants} className="mt-4 flex scroll-mt-4 flex-wrap gap-2">
            <Chip pressed={!picked} type="submit" onClick={(e) => { pick(e); }}>{t.view.everyone}</Chip>
            {bill.participants.map(({ participant_id: id, name }) => (
              <Chip key={id} className="text-left" name="p" pressed={picked?.participant.participant_id === id} type="submit" value={id} onClick={(e) => { pick(e, id); }}>
                {name}
              </Chip>
            ))}
          </form>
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
