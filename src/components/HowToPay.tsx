'use client';

import { Check, Copy, ExternalLink } from 'lucide-react';

import Button, { buttonVariants } from '@/components/ui/button';
import { type Dictionary } from '@/dictionaries/es';
import { useCopy } from '@/lib/useCopy';
import { cn } from '@/lib/utils';
import { type PaymentDetails } from '@/types/index';
import { readPaymentField, transferBlock, transferFields } from '@/utils/payment';
import { fill } from '@/utils/text';

interface HowToPayProps {
  payer: string;
  details: PaymentDetails;
  t: Dictionary['payment'];
}

function CopyField({ label, value, t }: { label: string; value: string; t: Dictionary['payment'] }) {
  const { copied, copy } = useCopy();
  return (
    <Button aria-label={copied ? t.copied : fill(t.copyField, { field: label })} variant="icon" onClick={() => void copy(value)}>
      {copied ? <Check aria-hidden size={20} /> : <Copy aria-hidden size={20} />}
    </Button>
  );
}

/** How to pay the payer back, for whoever has the view link. Nothing without details. */
export default function HowToPay({ payer, details, t }: HowToPayProps) {
  const { copied, copy } = useCopy();
  const fields = transferFields(details);
  // Checked again where it can be tapped
  const link = readPaymentField('payment_link', details.payment_link ?? null).value;
  if (fields.length === 0 && !link) {
    return null;
  }

  return (
    <section className="bg-card p-4">
      <h2 className="type-heading wrap-anywhere">{fill(t.title, { name: payer })}</h2>
      {fields.length > 0 ? (
        <dl className="mt-2 divide-y divide-border">
          {fields.map(({ field, value }) => (
            <div key={field} className="py-1">
              <dt className="type-small text-muted-foreground">{t.labels[field]}</dt>
              <dd className="-mt-1 flex items-center justify-between gap-2">
                <span className={cn('min-w-0 wrap-anywhere', (field === 'transfer_rut' || field === 'transfer_account_number') && 'type-money-input')}>{value}</span>
                <CopyField label={t.inSentence[field]} t={t} value={value} />
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      <div className="mt-3 flex flex-col gap-2">
        {fields.length > 0 ? (
          <Button onClick={() => void copy(transferBlock(details))}>
            {copied ? <Check aria-hidden size={20} /> : <Copy aria-hidden size={20} />}
            {copied ? t.copied : t.copyAll}
          </Button>
        ) : null}
        {link ? (
          <a className={buttonVariants({ variant: 'secondary' })} href={link} rel="noopener noreferrer" target="_blank">
            <span className="min-w-0">
              {t.pay}
              {/* Whole, so that nobody is fooled by how it starts */}
              <span className="type-small block wrap-anywhere text-muted-foreground">{new URL(link).host}</span>
            </span>
            <ExternalLink aria-hidden className="shrink-0" size={20} />
            <span className="sr-only">{t.newTab}</span>
          </a>
        ) : null}
      </div>
    </section>
  );
}
