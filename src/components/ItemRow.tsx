'use client';

import { Trash2 } from 'lucide-react';

import DiscountField from '@/components/DiscountField';
import FieldError from '@/components/FieldError';
import { TooMany } from '@/components/Given';
import PriceInput from '@/components/PriceInput';
import Stepper from '@/components/Stepper';
import Button from '@/components/ui/button';
import { WrappingInput } from '@/components/ui/input';
import { type Dictionary } from '@/dictionaries/es';
import { type BillState, type BillStore } from '@/lib/billStore';
import { moveOnEnter } from '@/lib/fields';
import { useField } from '@/lib/useField';
import { cn } from '@/lib/utils';
import { type ViewItem } from '@/types/index';
import { formatCurrency } from '@/utils/calculations';
import { fill } from '@/utils/text';

interface ItemRowProps {
  item: ViewItem;
  /** What its discount takes off, in pesos. */
  discount: number;
  errors: BillState['errors'];
  /** Whether its quantity and what else can be done with it show under it. */
  open: boolean;
  /** It was just typed again. */
  raised: boolean;
  store: BillStore;
  t: Dictionary;
  onToggle: () => void;
}

export default function ItemRow({ item, discount, errors, open, raised, store, t, onToggle }: ItemRowProps) {
  const { item_id: id, quantity } = item;
  const name = useField({
    value: item.name,
    error: errors[`${id}.name`],
    check: (text) => (text.trim() ? undefined : 'emptyItemName'),
    save: (text) => { store.editItem(id, { name: text.trim() }); },
  });
  const price = useField({
    value: String(item.price),
    error: errors[`${id}.price`],
    check: (text) => (text ? undefined : 'emptyPrice'),
    save: (text) => { store.editItem(id, { price: Number(text) }); },
  });
  const quantityError = errors[`${id}.quantity`];
  const discountError = errors[`${id}.discount_percentage`] ?? errors[`${id}.discount_amount`];
  const showsOptions = open || quantityError !== undefined || discountError !== undefined;

  return (
    <li className={cn('-mx-2 rounded-sm px-2 py-1 transition-colors duration-150 ease-out', raised && 'bg-accent')}>
      <div aria-label={item.name} className="flex items-start gap-2" role="group">
        <WrappingInput
          aria-describedby={name.error ? `${id}-name-error` : undefined}
          aria-invalid={name.error !== undefined}
          aria-label={t.items.item}
          autoComplete="off"
          autoCorrect="off"
          className="flex-1"
          enterKeyHint="next"
          value={name.value}
          onBlur={name.onBlur}
          onKeyDown={moveOnEnter}
          onValueChange={name.onValueChange}
        />
        <PriceInput
          aria-describedby={price.error ? `${id}-price-error` : undefined}
          aria-invalid={price.error !== undefined}
          aria-label={t.items.price}
          locale={t.locale}
          value={price.value}
          onBlur={price.onBlur}
          onKeyDown={moveOnEnter}
          onValueChange={price.onValueChange}
        />
        <button
          aria-expanded={showsOptions}
          aria-label={fill(t.items.options, { count: quantity, name: item.name })}
          className={cn(
            'type-money-input h-12 min-w-11 shrink-0 rounded-lg border border-input px-1 transition-colors duration-150 ease-out hover:bg-accent active:bg-accent',
            showsOptions && 'border-2 border-foreground',
          )}
          type="button"
          onClick={onToggle}
        >
          ×{quantity}
        </button>
      </div>
      <FieldError error={name.error} id={`${id}-name-error`} t={t} onRetry={store.retry} />
      <FieldError error={price.error} id={`${id}-price-error`} t={t} onRetry={store.retry} />

      {discount > 0 ? (
        <p className="type-small px-3 pt-1 text-muted-foreground">
          {t.discount.label}{item.discount_percentage ? ` ${item.discount_percentage}%` : ''}: −{formatCurrency(discount, t.locale)}
        </p>
      ) : null}

      {showsOptions ? (
        <div className="space-y-2 pt-2 pb-3">
          <div className="flex items-start justify-between gap-2">
            <Stepper
              error={quantityError}
              errorId={`${id}-quantity-error`}
              quantity={quantity}
              t={t}
              onChange={(next) => { store.editItem(id, { quantity: next }); }}
              onDelete={() => { store.deleteItem(id); }}
              onRetry={store.retry}
            />
            {/* At one, the minus is what deletes it */}
            {quantity > 1 ? (
              <Button aria-label={t.items.delete} className="size-12" variant="icon" onClick={() => { store.deleteItem(id); }}>
                <Trash2 aria-hidden size={20} />
              </Button>
            ) : null}
          </div>
          <DiscountField
            discount={item}
            error={discountError}
            id={`${id}-discount`}
            t={t}
            onRetry={store.retry}
            onSave={(change) => { store.editItem(id, change); }}
          />
        </div>
      ) : null}
      {/* Last, so that it moves nothing the finger is on */}
      <p aria-live="polite" className="type-small not-empty:pt-1 not-empty:pb-2"><TooMany item={item} t={t}> {t.items.fixTooMany}</TooMany></p>
    </li>
  );
}
