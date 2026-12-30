'use client';

import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import FieldError from '@/components/FieldError';
import PriceInput from '@/components/PriceInput';
import { WrappingInput } from '@/components/ui/input';
import { type Dictionary } from '@/dictionaries/es';
import { focusField, leaves, moveFocus, moveOnEnter } from '@/lib/fields';
import { type ErrorCode } from '@/types/index';

interface NewItemRowProps {
  t: Dictionary;
  onAdd: (name: string, price: number) => void;
}

/** Where the next item is typed. It is always there, so going to it from the last price never closes the keyboard. */
export default function NewItemRow({ t, onAdd }: NewItemRowProps) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [error, setError] = useState<ErrorCode>();
  const nameRef = useRef<HTMLTextAreaElement>(null);
  const priceRef = useRef<HTMLInputElement>(null);
  const isEmpty = !name.trim() && !price;

  /** Adds the item, or says what it lacks. */
  function add(): boolean {
    const problem = !name.trim() ? 'emptyItemName' : !price ? 'emptyPrice' : undefined;
    setError(problem);
    if (problem) {
      return false;
    }
    onAdd(name, Number(price));
    setName('');
    setPrice('');
    return true;
  }
  function handleBlur(e: React.FocusEvent) {
    const row = e.currentTarget.closest('li');
    if (row && leaves(row, e)) {
      if (isEmpty) {
        setError(undefined);
      } else {
        add();
      }
    }
  }
  function handleNameKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && isEmpty && priceRef.current) {
      // Nothing more to add
      e.preventDefault();
      moveFocus(priceRef.current, 1);
    } else {
      moveOnEnter(e);
    }
  }
  function handlePriceKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.shiftKey || isEmpty || (e.key !== 'Enter' && e.key !== 'Tab')) {
      moveOnEnter(e);
      return;
    }
    if (e.key === 'Tab' && (!name.trim() || !price)) {
      // Never a trap: it leaves, and the row says what it lacks
      return;
    }
    e.preventDefault();
    // The new item is on the page before the focus moves, so the scroll that follows is the right one
    const added = flushSync(add);
    const next = added || !name.trim() ? nameRef.current : priceRef.current;
    if (next) {
      focusField(next);
    }
  }

  return (
    <li className="py-1">
      <div className="flex items-start gap-2">
        <WrappingInput
          ref={nameRef}
          aria-describedby={error === 'emptyItemName' ? 'new-item-error' : undefined}
          aria-invalid={error === 'emptyItemName'}
          aria-label={t.items.item}
          autoComplete="off"
          autoCorrect="off"
          className="flex-1"
          enterKeyHint="next"
          placeholder={t.items.item}
          value={name}
          onBlur={handleBlur}
          onKeyDown={handleNameKey}
          onValueChange={(text) => {
            setName(text);
            setError(undefined);
          }}
        />
        {/* As far from the edge as the prices above, which have the quantity beside them */}
        <PriceInput
          ref={priceRef}
          aria-describedby={error === 'emptyPrice' ? 'new-item-error' : undefined}
          aria-invalid={error === 'emptyPrice'}
          aria-label={t.items.price}
          className="mr-13"
          locale={t.locale}
          placeholder="0"
          value={price}
          onBlur={handleBlur}
          onKeyDown={handlePriceKey}
          onValueChange={(text) => {
            setPrice(text);
            setError(undefined);
          }}
        />
      </div>
      <FieldError error={error} id="new-item-error" t={t} />
    </li>
  );
}
