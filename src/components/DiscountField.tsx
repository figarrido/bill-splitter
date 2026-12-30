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
}

/** A discount in % or in pesos. Empty is none. */
export default function DiscountField({ id, discount: { discount_percentage, discount_amount }, error, t, onSave, onRetry }: DiscountFieldProps) {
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
    </div>
  );
}
