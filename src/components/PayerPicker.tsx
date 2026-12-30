'use client';

import { ChevronDown, ChevronUp } from 'lucide-react';
import { useRef, useState } from 'react';

import FieldError from '@/components/FieldError';
import Button from '@/components/ui/button';
import Chip from '@/components/ui/chip';
import { type Dictionary } from '@/dictionaries/es';
import { type BillState, type BillStore } from '@/lib/billStore';
import { fill } from '@/utils/text';

/** Who paid the venue: a quiet question until somebody opens it, then its answer. */
export default function PayerPicker({ bill, store, t }: { bill: BillState; store: BillStore; t: Dictionary }) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const payer = bill.participants.find((p) => p.participant_id === bill.payer_id);
  const Icon = open ? ChevronUp : ChevronDown;

  function pick(id: string | null) {
    if (id !== (payer?.participant_id ?? null)) {
      store.editBill({ payer_id: id });
    }
    setOpen(false);
    buttonRef.current?.focus({ preventScroll: true });
  }

  return (
    <div className="mt-1">
      <Button ref={buttonRef} aria-expanded={open} className="max-w-full py-1 text-left" variant="link" onClick={() => { setOpen(!open); }}>
        <span className="min-w-0 wrap-anywhere">{payer ? fill(t.participants.paid, { name: payer.name }) : t.participants.whoPaid}</span>
        <Icon aria-hidden className="shrink-0" size={20} />
      </Button>
      {open ? (
        <div aria-label={t.participants.whoPaid} className="mt-2 flex flex-wrap gap-2" role="group">
          {bill.participants.map(({ participant_id: id, name }) => (
            <Chip key={id} className="text-left" pressed={payer?.participant_id === id} onClick={() => { pick(id); }}>{name}</Chip>
          ))}
          <Chip pressed={!payer} onClick={() => { pick(null); }}>{t.participants.nobodyPaid}</Chip>
        </div>
      ) : null}
      <FieldError error={bill.errors['bill.payer_id']} t={t} onRetry={store.retry} />
    </div>
  );
}
