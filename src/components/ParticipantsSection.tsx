'use client';

import { X } from 'lucide-react';
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import FieldError from '@/components/FieldError';
import PayerPicker from '@/components/PayerPicker';
import PaymentForm from '@/components/PaymentForm';
import Button from '@/components/ui/button';
import Input from '@/components/ui/input';
import { type Dictionary } from '@/dictionaries/es';
import { type BillState, type BillStore } from '@/lib/billStore';
import { focusField, leaves, moveOnEnter } from '@/lib/fields';
import { cn } from '@/lib/utils';
import { type ErrorCode } from '@/types/index';
import { PAYMENT_FIELDS } from '@/utils/payment';
import { capitalize, fill } from '@/utils/text';

interface ParticipantsSectionProps {
  bill: BillState;
  store: BillStore;
  t: Dictionary;
}

export default function ParticipantsSection({ bill, store, t }: ParticipantsSectionProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState<ErrorCode>();
  // The fields on the page, by number: one, or for an instant the used one and the next
  const [fields, setFields] = useState([0]);
  const inputRef = useRef<HTMLInputElement>(null);

  const payer = bill.participants.find((p) => p.participant_id === bill.payer_id);

  function add() {
    const problem = name.trim() ? store.addParticipant(capitalize(name.trim())) : 'emptyParticipantName';
    setError(problem);
    if (!problem) {
      setName('');
    }
    return !problem;
  }
  /**
   * An iPhone turns capitals on when a field gets the focus, not when it is emptied: each name gets a new field.
   * Both are on the page while the focus goes from one to the other, or the keyboard would close.
   */
  function addAndStay() {
    const next = fields[0] + 1;
    if (flushSync(add)) {
      flushSync(() => { setFields([fields[0], next]); });
    }
    if (inputRef.current) {
      focusField(inputRef.current);
    }
    setFields((shown) => shown.slice(-1));
  }

  return (
    <section>
      <h2 className="type-heading mb-3">
        <label htmlFor="participant-name">{t.participants.title}</label>
      </h2>

      {bill.participants.length > 0 ? (
        <ul className="mb-2 flex flex-wrap gap-2">
          {bill.participants.map(({ participant_id: id, name: added }) => {
            // Whoever is not the payer has no form to say it in
            const saveError = ['name', ...(id === bill.payer_id ? [] : PAYMENT_FIELDS)].map((field) => bill.errors[`${id}.${field}`]).find(Boolean);
            return (
              <li key={id} className="max-w-full">
                <span className={cn('type-label flex min-h-12 w-fit max-w-full items-center rounded-full border border-input bg-card pl-4', saveError && 'border-2 border-destructive')}>
                  <span className="min-w-0 py-1 wrap-anywhere">{added}</span>
                  <Button
                    aria-label={fill(t.participants.remove, { name: added })}
                    className="rounded-full"
                    variant="icon"
                    onClick={() => { store.removeParticipant(id); }}
                  >
                    <X aria-hidden size={20} />
                  </Button>
                </span>
                <FieldError error={saveError} t={t} onRetry={store.retry} />
              </li>
            );
          })}
        </ul>
      ) : null}

      <div className="flex gap-2">
        {fields.map((number, i) => {
          const isLast = i === fields.length - 1;
          return (
        <Input
          key={number}
          ref={isLast ? inputRef : undefined}
          aria-describedby={error ? 'participant-name-error' : undefined}
          aria-invalid={error !== undefined}
          autoCapitalize="words"
          autoComplete="off"
          autoCorrect="off"
          className="flex-1"
          enterKeyHint="next"
          id={isLast ? 'participant-name' : undefined}
          placeholder={t.participants.namePlaceholder}
          type="text"
          value={name}
          onBlur={(e) => {
            if (name.trim() && leaves(e.currentTarget, e)) {
              add();
            }
          }}
          onChange={(e) => {
            setName(e.target.value);
            setError(undefined);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && name.trim()) {
              e.preventDefault();
              addAndStay();
            } else {
              moveOnEnter(e);
            }
          }}
        />
          );
        })}
        {/* The field keeps the focus, and with it the keyboard */}
        <Button variant="secondary" onClick={addAndStay} onMouseDown={(e) => { e.preventDefault(); }}>
          {t.participants.add}
        </Button>
      </div>
      <FieldError error={error} id="participant-name-error" t={t} onRetry={store.retry} />
      {bill.participants.length > 0 ? <PayerPicker bill={bill} store={store} t={t} /> : null}
      {payer ? <PaymentForm key={payer.participant_id} bill={bill} payer={payer} store={store} t={t} /> : null}
    </section>
  );
}
