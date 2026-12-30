'use client';

import { useState } from 'react';
import { flushSync } from 'react-dom';

import DiscountField from '@/components/DiscountField';
import FieldError from '@/components/FieldError';
import Button from '@/components/ui/button';
import NumberInput from '@/components/ui/number-input';
import { type Dictionary } from '@/dictionaries/es';
import { type BillState, type BillStore } from '@/lib/billStore';
import { focusField, moveOnEnter } from '@/lib/fields';
import { useField } from '@/lib/useField';
import { type BillShares } from '@/types/index';
import { formatCurrency } from '@/utils/calculations';

interface BillTotalsProps {
  bill: BillState;
  amounts: BillShares;
  store: BillStore;
  t: Dictionary;
}

/** What the items add up to, and what goes on top. The total itself is in the bar. */
export default function BillTotals({ bill, amounts: { subtotal, itemDiscounts, billDiscount, tip }, store, t }: BillTotalsProps) {
  const field = useField({
    value: String(bill.tip_percentage),
    error: bill.errors['bill.tip_percentage'],
    check: (text) => (text && Number(text) <= 100 ? undefined : 'invalidTip'),
    save: (text) => { store.editBill({ tip_percentage: Number(text) }); },
  });

  const [asked, setAsked] = useState(false);
  const discountError = bill.errors['bill.discount_percentage'] ?? bill.errors['bill.discount_amount'];
  const showsDiscount = asked || bill.discount_percentage != null || bill.discount_amount != null || discountError !== undefined;

  function addDiscount() {
    flushSync(() => { setAsked(true); });
    const added = document.getElementById('bill-discount');
    if (added) {
      focusField(added);
    }
  }

  return (
    <section className="mt-4 border-t border-dashed border-input pt-4">
      <p className="flex justify-between gap-4">
        <span>{t.items.subtotal}</span>
        <span className="type-receipt">{formatCurrency(subtotal, t.locale)}</span>
      </p>
      {itemDiscounts > 0 ? (
        <p className="mt-2 flex justify-between gap-4">
          <span>{t.items.itemDiscounts}</span>
          <span className="type-receipt">−{formatCurrency(itemDiscounts, t.locale)}</span>
        </p>
      ) : null}
      <div className="mt-2 flex items-center gap-2">
        <label htmlFor="tip">{t.items.tip}</label>
        <NumberInput
          aria-describedby={field.error ? 'tip-error' : undefined}
          aria-invalid={field.error !== undefined}
          className="type-money-input w-14 px-1 text-center"
          enterKeyHint={showsDiscount ? 'next' : 'done'}
          id="tip"
          locale={t.locale}
          maxDigits={3}
          value={field.value}
          onBlur={field.onBlur}
          onKeyDown={moveOnEnter}
          onValueChange={field.onValueChange}
        />
        <span>%</span>
        <span className="type-receipt ml-auto">{formatCurrency(tip, t.locale)}</span>
      </div>
      <FieldError error={field.error} id="tip-error" t={t} onRetry={store.retry} />
      {showsDiscount ? (
        <div className="mt-2">
          <DiscountField
            cap={{ value: bill.discount_cap, error: bill.errors['bill.discount_cap'], onSave: (discount_cap) => { store.editBill({ discount_cap }); } }}
            discount={bill}
            error={discountError}
            id="bill-discount"
            t={t}
            onRetry={store.retry}
            onSave={(discount) => {
              // Emptied, it stays: what is under the finger never goes away
              setAsked(true);
              // Only a percentage has a cap
              store.editBill(discount.discount_percentage === null && bill.discount_cap != null ? { ...discount, discount_cap: null } : discount);
            }}
          />
          {billDiscount > 0 ? (
            <p className="mt-2 flex justify-between gap-4">
              <span>{t.discount.takesOff}</span>
              <span className="type-receipt">−{formatCurrency(billDiscount, t.locale)}</span>
            </p>
          ) : null}
        </div>
      ) : (
        <Button className="mt-1" variant="link" onClick={addDiscount}>{t.discount.add}</Button>
      )}
    </section>
  );
}
