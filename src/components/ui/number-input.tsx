'use client';

import { useState } from 'react';
import { flushSync } from 'react-dom';

import Input from '@/components/ui/input';
import { digits } from '@/lib/fields';

interface NumberInputProps extends Omit<React.ComponentProps<'input'>, 'value' | 'type' | 'inputMode'> {
  /** Digits only, or empty. */
  value: string;
  /** For the thousands separator, shown while the field is not in use. */
  locale: string;
  maxDigits?: number;
  onValueChange: (value: string) => void;
}

/** A whole number, on the phone's number pad. Not `type="number"`: that takes "e" and signs, and shows no separators. */
export default function NumberInput({ value, locale, maxDigits = 9, onValueChange, onBlur, onFocus, ...props }: NumberInputProps) {
  const [inUse, setInUse] = useState(false);

  return (
    <Input
      autoComplete="off"
      enterKeyHint="next"
      inputMode="numeric"
      type="text"
      value={inUse || !value ? value : Number(value).toLocaleString(locale)}
      onBlur={(e) => { setInUse(false); onBlur?.(e); }}
      onChange={(e) => { onValueChange(digits(e.target.value, maxDigits)); }}
      onFocus={(e) => {
        const field = e.currentTarget;
        // Tab selects it all, to type over it; losing the separators would undo that
        const selected = field.selectionStart === 0 && field.selectionEnd === field.value.length;
        flushSync(() => { setInUse(true); });
        if (selected) {
          field.select();
        }
        onFocus?.(e);
      }}
      {...props}
    />
  );
}
