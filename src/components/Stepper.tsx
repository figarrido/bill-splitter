import { Minus, Plus, Trash2 } from 'lucide-react';

import FieldError from '@/components/FieldError';
import Button from '@/components/ui/button';
import NumberInput from '@/components/ui/number-input';
import { type Dictionary } from '@/dictionaries/es';
import { moveOnEnter } from '@/lib/fields';
import { useField } from '@/lib/useField';
import { type ErrorCode } from '@/types/index';

interface StepperProps {
  quantity: number;
  error?: ErrorCode;
  errorId: string;
  t: Dictionary;
  onChange: (quantity: number) => void;
  /** One less than 1. */
  onDelete: () => void;
  onRetry: () => void;
}

/** A quantity between a minus and a plus. */
export default function Stepper({ quantity, error, errorId, t, onChange, onDelete, onRetry }: StepperProps) {
  const field = useField({
    value: String(quantity),
    error,
    check: (text) => (Number(text) >= 1 ? undefined : 'invalidQuantity'),
    save: (text) => { onChange(Number(text)); },
  });

  return (
    <div>
      <div className="flex items-center gap-2">
        <Button
          aria-label={quantity > 1 ? t.items.decrease : t.items.delete}
          className="size-12 border border-input bg-card"
          variant="icon"
          onClick={() => {
            if (quantity > 1) {
              onChange(quantity - 1);
            } else {
              onDelete();
            }
          }}
        >
          {quantity > 1 ? <Minus aria-hidden size={20} /> : <Trash2 aria-hidden size={20} />}
        </Button>
        <NumberInput
          aria-describedby={field.error ? errorId : undefined}
          aria-invalid={field.error !== undefined}
          aria-label={t.items.quantity}
          className="type-money-input w-14 px-1 text-center"
          locale={t.locale}
          maxDigits={3}
          value={field.value}
          onBlur={field.onBlur}
          onKeyDown={moveOnEnter}
          onValueChange={field.onValueChange}
        />
        <Button aria-label={t.items.increase} className="size-12 border border-input bg-card" variant="icon" onClick={() => { onChange(quantity + 1); }}>
          <Plus aria-hidden size={20} />
        </Button>
      </div>
      <FieldError error={field.error} id={errorId} t={t} onRetry={onRetry} />
    </div>
  );
}
