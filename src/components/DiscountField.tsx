'use client';

import { useRef, useState } from 'react';

import FieldError from '@/components/FieldError';
import PriceInput from '@/components/PriceInput';
import Chip from '@/components/ui/chip';
import { type Dictionary } from '@/dictionaries/es';
import { focusField, moveOnEnter } from '@/lib/fields';
import { useField } from '@/lib/useField';
import { type Discount, type ErrorCode } from '@/types/index';

interface DiscountFieldProps {
  id: string;
  discount: Discount;
  error?: ErrorCode;
  t: Dictionary;
  /** Always both, one of them or the two null. */
  onSave: (discount: Required<Discount>) => void;
  onRetry: () => void;
  /** With it, a percentage can have a cap. */
  cap?: { value?: number | null; error?: ErrorCode; onSave: (cap: number | null) => void };
}

/** A discount in % or in pesos. Empty is none. */
export default function DiscountField({ id, discount: { discount_percentage, discount_amount }, error, t, onSave, onRetry, cap }: DiscountFieldProps) {
  const [picked, setPicked] = useState<'%' | '$'>();
  const unit = picked ?? (discount_amount == null ? '%' : '$');
  const fieldRef = useRef<HTMLInputElement>(null);
  const field = useField({
    value: String(discount_percentage ?? discount_amount ?? ''),
    error,
    check: (text) => (unit === '%' && Number(text) > 100 ? 'invalidDiscount' : undefined),
    save: (text) => {
      const value = Number(text) || null;
      onSave({ discount_percentage: unit === '%' ? value : null, discount_amount: unit === '$' ? value : null });
    },
  });

  const capField = useField({
    value: String(cap?.value ?? ''),
    error: cap?.error,
    check: () => undefined,
    save: (text) => { cap?.onSave(Number(text) || null); },
  });
  // As soon as there is a percentage, so that "Siguiente" finds it
  const showsCap = cap !== undefined && unit === '%' && Number(field.value) > 0 && Number(field.value) <= 100;

  function pick(next: '%' | '$') {
    setPicked(next);
    // The number stays and counts as typed again: leaving the field saves it in its new unit
    field.onValueChange(field.value);
    if (fieldRef.current) {
      focusField(fieldRef.current);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={id}>{t.discount.label}</label>
        <div className="ml-auto flex gap-2">
          {(['%', '$'] as const).map((option) => (
            <Chip
              key={option}
              aria-label={option === '%' ? t.discount.percentage : t.discount.amount}
              className="type-money-input min-w-12"
              pressed={unit === option}
              onClick={() => { pick(option); }}
              // The field keeps the focus, and with it the keyboard
              onMouseDown={(e) => { e.preventDefault(); }}
            >
              {option}
            </Chip>
          ))}
          <PriceInput
            ref={fieldRef}
            aria-describedby={field.error ? `${id}-error` : undefined}
            aria-invalid={field.error !== undefined}
            enterKeyHint={cap && !showsCap ? 'done' : 'next'}
            id={id}
            locale={t.locale}
            placeholder="0"
            unit={unit}
            value={field.value}
            onBlur={field.onBlur}
            onKeyDown={moveOnEnter}
            onValueChange={field.onValueChange}
          />
        </div>
      </div>
      <FieldError error={field.error} id={`${id}-error`} t={t} onRetry={onRetry} />
      {showsCap ? (
        <>
          <div className="mt-2 flex items-center justify-between gap-2">
            <label htmlFor={`${id}-cap`}>{t.discount.cap}</label>
            <PriceInput
              aria-describedby={capField.error ? `${id}-cap-error` : undefined}
              aria-invalid={capField.error !== undefined}
              enterKeyHint="done"
              id={`${id}-cap`}
              locale={t.locale}
              placeholder="0"
              value={capField.value}
              onBlur={capField.onBlur}
              onKeyDown={moveOnEnter}
              onValueChange={capField.onValueChange}
            />
          </div>
          <FieldError error={capField.error} id={`${id}-cap-error`} t={t} onRetry={onRetry} />
        </>
      ) : null}
    </div>
  );
}
