'use client';

import { ChevronDown, ChevronUp } from 'lucide-react';
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import FieldError from '@/components/FieldError';
import Button from '@/components/ui/button';
import Input, { Select } from '@/components/ui/input';
import { type Dictionary } from '@/dictionaries/es';
import { type BillState, type BillStore, type EditedParticipant } from '@/lib/billStore';
import { focusField, moveOnEnter } from '@/lib/fields';
import { useField } from '@/lib/useField';
import { cn } from '@/lib/utils';
import { type PaymentDetails } from '@/types/index';
import { ACCOUNT_TYPES, BANKS, fillAccountNumber, formatRut, PAYMENT_FIELDS, readPaymentField } from '@/utils/payment';

/** The bank that is not in the list. */
const OTHER = 'other';

interface PaymentFormProps {
  payer: EditedParticipant;
  bill: BillState;
  store: BillStore;
  t: Dictionary;
}

interface DetailProps extends PaymentFormProps {
  field: keyof PaymentDetails;
  label: string;
}

const errorOf = ({ payer, bill, field }: Pick<DetailProps, 'payer' | 'bill' | 'field'>) => bill.errors[`${payer.participant_id}.${field}`];

/** One detail: its label above, its error under it, and saved when it is left. */
function DetailInput({ field, label, payer, bill, store, t, className, id = field, ...props }: DetailProps & React.ComponentProps<'input'>) {
  const stored = payer[field] ?? '';
  const check = (text: string) => readPaymentField(field, text).error;
  function save(text: string) {
    const { value } = readPaymentField(field, text);
    if (value !== undefined) {
      store.editParticipant(payer.participant_id, fillAccountNumber(payer, { [field]: value }));
    }
  }
  const { value, error, onValueChange, onBlur } = useField({
    value: field === 'transfer_rut' ? formatRut(stored) : stored, error: errorOf({ payer, bill, field }), check, save,
  });

  return (
    <div className={className}>
      <label className="type-label mb-1 block" htmlFor={id}>{label}</label>
      <Input
        aria-describedby={error ? `${id}-error` : undefined}
        aria-invalid={error !== undefined}
        autoCapitalize="none"
        autoComplete="off"
        autoCorrect="off"
        className={cn((field === 'transfer_rut' || field === 'transfer_account_number') && 'type-money-input')}
        enterKeyHint="next"
        id={id}
        spellCheck={false}
        type="text"
        value={value}
        onBlur={onBlur}
        onChange={(e) => {
          const text = field === 'transfer_account_number' ? e.target.value.replace(/\D/g, '').slice(0, 20) : e.target.value;
          // The browser fills the name and the email together, and nobody leaves the one that was not in use
          if (document.activeElement !== e.target && !check(text)) {
            save(text);
          } else {
            onValueChange(text);
          }
        }}
        onKeyDown={moveOnEnter}
        {...props}
      />
      <FieldError error={error} id={`${id}-error`} t={t} onRetry={store.retry} />
    </div>
  );
}

function DetailSelect({ field, label, payer, bill, store, t, onPick, ...props }: DetailProps & { onPick: (value: string) => void } & React.ComponentProps<'select'>) {
  // With another bank, it is of the field for its name
  const error = props.value === OTHER ? undefined : errorOf({ payer, bill, field });
  return (
    <>
      <label className="type-label mb-1 block" htmlFor={field}>{label}</label>
      <Select
        aria-describedby={error ? `${field}-error` : undefined}
        aria-invalid={error !== undefined}
        id={field}
        onChange={(e) => { onPick(e.target.value); }}
        onKeyDown={moveOnEnter}
        {...props}
      />
      <FieldError error={error} id={`${field}-error`} t={t} onRetry={store.retry} />
    </>
  );
}

/** How to pay the payer back: a quiet line until somebody opens it. Give it the payer's id as `key`: what is half typed is theirs. */
export default function PaymentForm(props: PaymentFormProps) {
  const { payer, bill, store, t } = props;
  const [open, setOpen] = useState(false);
  const [other, setOther] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const shown = open || PAYMENT_FIELDS.some((field) => errorOf({ payer, bill, field }));
  const isEmpty = PAYMENT_FIELDS.every((field) => !payer[field]);
  const bank = payer.transfer_bank ?? '';
  const isOther = other || (bank !== '' && !BANKS.includes(bank));
  const Icon = shown ? ChevronUp : ChevronDown;

  function toggle() {
    if (!shown) {
      flushSync(() => { setOpen(true); });
      const first = document.getElementById('transfer_name');
      if (isEmpty && first) {
        focusField(first);
      }
      return;
    }
    // An iPhone leaves the focus in the field: this saves it, or says what is wrong with it, and then it stays open
    flushSync(() => { buttonRef.current?.focus({ preventScroll: true }); });
    setOpen(Boolean(formRef.current?.querySelector('[aria-invalid="true"]')));
  }
  function edit(change: PaymentDetails) {
    store.editParticipant(payer.participant_id, fillAccountNumber(payer, change));
  }

  return (
    <div>
      <Button ref={buttonRef} aria-expanded={shown} className="py-1 text-left" variant="link" onClick={toggle}>
        {isEmpty ? t.payment.add : t.payment.edit}
        <Icon aria-hidden className="shrink-0" size={20} />
      </Button>
      <div ref={formRef} className="mt-1" hidden={!shown}>
        <p className="text-muted-foreground">{t.payment.hint}</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <DetailInput {...props} autoCapitalize="words" autoComplete="name" field="transfer_name" label={t.payment.labels.transfer_name} maxLength={100} />
          {/* The usual keyboard: the number pad has no K */}
          <DetailInput {...props} autoCapitalize="characters" field="transfer_rut" label={t.payment.labels.transfer_rut} placeholder="12.345.678-5" />
          <div>
            <DetailSelect
              {...props}
              className={cn(!isOther && !bank && 'text-muted-foreground')}
              field="transfer_bank"
              label={t.payment.labels.transfer_bank}
              value={isOther ? OTHER : bank}
              onPick={(value) => {
                setOther(value === OTHER);
                edit({ transfer_bank: value === OTHER ? null : value || null });
              }}
            >
              <option value="">{t.payment.pickBank}</option>
              {BANKS.map((name) => <option key={name}>{name}</option>)}
              <option value={OTHER}>{t.payment.otherBank}</option>
            </DetailSelect>
            {isOther ? <DetailInput {...props} autoCapitalize="words" className="mt-3" field="transfer_bank" id="other-bank" label={t.payment.bankName} maxLength={60} /> : null}
          </div>
          <div>
            <DetailSelect
              {...props}
              className={cn(!payer.transfer_account_type && 'text-muted-foreground')}
              field="transfer_account_type"
              label={t.payment.labels.transfer_account_type}
              value={payer.transfer_account_type ?? ''}
              onPick={(value) => { edit({ transfer_account_type: value || null }); }}
            >
              <option value="">{t.payment.pickType}</option>
              {[...ACCOUNT_TYPES].map(([type, name]) => <option key={type} value={type}>{name}</option>)}
            </DetailSelect>
          </div>
          <DetailInput {...props} field="transfer_account_number" inputMode="numeric" label={t.payment.labels.transfer_account_number} />
          <DetailInput {...props} autoComplete="email" field="transfer_email" inputMode="email" label={t.payment.labels.transfer_email} />
          <DetailInput {...props} className="sm:col-span-2" field="payment_link" inputMode="url" label={t.payment.labels.payment_link} placeholder="https://" />
        </div>
      </div>
    </div>
  );
}
