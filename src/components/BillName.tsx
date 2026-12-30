'use client';

import { Pencil } from 'lucide-react';
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import FieldError from '@/components/FieldError';
import Input from '@/components/ui/input';
import { type Dictionary } from '@/dictionaries/es';
import { type BillState, type BillStore } from '@/lib/billStore';
import { moveOnEnter } from '@/lib/fields';
import { useField } from '@/lib/useField';

interface BillNameProps {
  bill: BillState;
  store: BillStore;
  t: Dictionary;
}

export default function BillName({ bill, store, t }: BillNameProps) {
  const [editing, setEditing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { value, error, onValueChange, onBlur, reset } = useField({
    value: bill.name,
    error: bill.errors['bill.name'],
    check: (text) => (text.trim() ? undefined : 'emptyBillName'),
    save: (text) => { store.editBill({ name: text.trim() }); },
  });

  if (!editing && !error) {
    return (
      <h1 className="type-title">
        <button
          className="flex min-h-12 w-full cursor-pointer items-center gap-2 rounded-lg text-left decoration-pink-line decoration-2 underline-offset-4 hover:underline"
          title={t.editor.rename}
          type="button"
          onClick={() => {
            // Now, not in an effect: an iPhone opens the keyboard only for a focus inside the tap
            flushSync(() => { setEditing(true); });
            inputRef.current?.focus();
            inputRef.current?.select();
          }}
        >
          <span className="min-w-0 wrap-anywhere">{bill.name}</span>
          <Pencil aria-hidden className="shrink-0" size={20} />
        </button>
      </h1>
    );
  }

  return (
    <div>
      <h1 className="sr-only">{bill.name}</h1>
      <Input
        ref={inputRef}
        aria-describedby={error ? 'bill-name-error' : undefined}
        aria-invalid={error !== undefined}
        aria-label={t.createBill.name}
        autoComplete="off"
        enterKeyHint="next"
        type="text"
        value={value}
        onBlur={() => {
          onBlur();
          setEditing(false);
        }}
        onChange={(e) => { onValueChange(e.target.value); }}
        onFocus={() => { setEditing(true); }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            reset();
            setEditing(false);
          } else {
            moveOnEnter(e);
          }
        }}
      />
      <FieldError error={error} id="bill-name-error" t={t} onRetry={store.retry} />
    </div>
  );
}
