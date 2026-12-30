'use client';

import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';

import AssignList from '@/components/AssignList';
import BillMenu from '@/components/BillMenu';
import BillName from '@/components/BillName';
import BillTotals from '@/components/BillTotals';
import CopyButton from '@/components/CopyButton';
import FieldBar from '@/components/FieldBar';
import ItemList from '@/components/ItemList';
import PageLink from '@/components/PageLink';
import PageShell from '@/components/PageShell';
import ParticipantsSection from '@/components/ParticipantsSection';
import TotalBar from '@/components/TotalBar';
import Button, { buttonVariants } from '@/components/ui/button';
import Chip from '@/components/ui/chip';
import { Warning } from '@/components/ui/message';
import { type Dictionary } from '@/dictionaries/es';
import { type BillStore, createBillStore } from '@/lib/billStore';
import { type Bill, type Participant, type ViewItem } from '@/types/index';
import { calculateShares } from '@/utils/calculations';
import { plural } from '@/utils/text';

interface BillEditorProps {
  bill: Bill;
  participants: Participant[];
  items: ViewItem[];
  t: Dictionary;
}

/** Bills left with something not saved yet: coming back finds it, and not what the server had. */
const leftUnsaved = new Map<string, BillStore>();

/** Two moments: writing down what the paper says, and saying who had what. */
export default function BillEditor({ bill: { bill_id: billId, code, name, tip_percentage, discount_percentage, discount_amount, discount_cap }, participants, items, t }: BillEditorProps) {
  const router = useRouter();
  // eslint-disable-next-line react/hook-use-state -- the same store for as long as the page is open
  const [store] = useState(() => leftUnsaved.get(billId) ?? createBillStore(billId, {
    name, tip_percentage, discount_percentage, discount_amount, discount_cap, participants, items,
  }));
  const bill = useSyncExternalStore(store.subscribe, store.getState, store.getState);
  const [assigning, setAssigning] = useState(false);
  const assignRef = useRef<HTMLButtonElement>(null);
  const amounts = calculateShares(bill);
  const unassigned = bill.items.filter((item) => item.assignee_ids.length === 0).length;

  useEffect(() => {
    const initial = store.getState();
    function warn(e: BeforeUnloadEvent) {
      if (store.hasUnsaved()) {
        e.preventDefault();
      }
    }
    window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('beforeunload', warn);
      if (store.getState() !== initial) {
        // The page that comes next may have been read before the last save
        leftUnsaved.set(billId, store);
        void store.settled().then(() => {
          if (!store.hasUnsaved()) {
            leftUnsaved.delete(billId);
          }
          router.refresh();
        });
      }
    };
  }, [billId, store, router]);

  function goAssign() {
    flushSync(() => { setAssigning(true); });
    assignRef.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  function goWrite(what: 'participants' | 'items') {
    flushSync(() => { setAssigning(false); });
    document.querySelector<HTMLElement>(what === 'participants' ? '#participant-name' : '#items textarea')?.focus();
  }

  return (
    <PageShell className="max-w-edit pt-2 pb-32 [&_:is(a,button,input,textarea)]:scroll-mb-28">
      <div className="flex items-center justify-between gap-4">
        <PageLink className={buttonVariants({ variant: 'link' })} href="/">
          <ArrowLeft aria-hidden size={20} />
          {t.editor.home}
        </PageLink>
        <div className="flex items-center gap-2">
          <PageLink className={buttonVariants({ variant: 'link' })} href={`/b/${code}`}>
            {t.editor.summary}
          </PageLink>
          <BillMenu billId={billId} t={t} />
        </div>
      </div>
      <BillName bill={bill} store={store} t={t} />

      <div aria-label={t.editor.steps} className="mt-2 flex flex-wrap gap-2" role="group">
        <Chip pressed={!assigning} onClick={() => { setAssigning(false); }}>{t.editor.write}</Chip>
        <Chip ref={assignRef} pressed={assigning} onClick={() => { setAssigning(true); }}>{t.editor.assign}</Chip>
      </div>

      {/* Hidden, not gone: what is half typed stays */}
      <div className="mt-6" hidden={assigning}>
        <ParticipantsSection bill={bill} store={store} t={t} />
        <div className="mt-8" id="items">
          <ItemList amounts={amounts.items} bill={bill} store={store} t={t} />
        </div>
        <BillTotals amounts={amounts} bill={bill} store={store} t={t} />
      </div>
      {assigning ? (
        <div className="mt-6">
          <AssignList amounts={amounts.items} bill={bill} store={store} t={t} onWrite={goWrite} />
        </div>
      ) : null}

      {bill.participants.length > 0 && unassigned > 0 ? (
        <Warning className="mt-4">{plural(t.locale, unassigned, t.view.unassigned)}</Warning>
      ) : null}

      <FieldBar t={t.editor}>
        {bill.items.length > 0 && !(assigning && bill.participants.length === 0) ? (
          <TotalBar t={t} total={amounts.total}>
            {assigning ? <CopyButton code={code} t={t.copyLink} variant="primary" /> : <Button onClick={goAssign}>{t.editor.goAssign}</Button>}
          </TotalBar>
        ) : null}
      </FieldBar>
    </PageShell>
  );
}
