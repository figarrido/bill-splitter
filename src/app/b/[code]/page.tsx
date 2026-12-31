import { notFound } from 'next/navigation';

import CopyButton from '@/components/CopyButton';
import HowToPay from '@/components/HowToPay';
import LanguageSwitch from '@/components/LanguageSwitch';
import PageLink from '@/components/PageLink';
import PageShell from '@/components/PageShell';
import { buttonVariants } from '@/components/ui/button';
import UnassignedWarning from '@/components/UnassignedWarning';
import { getDictionary } from '@/lib/language';
import { billMetadata, readBill } from '@/lib/linkPreview';
import { calculateShares, formatCurrency } from '@/utils/calculations';
import { fill } from '@/utils/text';

import type { Metadata } from 'next';

interface SummaryPageProps {
  params: Promise<{ code: string }>;
}

export async function generateMetadata({ params }: SummaryPageProps): Promise<Metadata> {
  return billMetadata((await params).code);
}

export default async function SummaryPage({ params }: SummaryPageProps) {
  const { code } = await params;

  const [billResult, t] = await Promise.all([readBill(code), getDictionary()]);
  if (!billResult.ok) {
    if (billResult.error === 'billNotFound') {
      notFound();
    }
    throw new Error(billResult.error);
  }
  const bill = billResult.data;
  const { participants, billDiscount: wholeDiscount, unassigned } = calculateShares(bill);
  const payer = bill.participants.find((p) => p.participant_id === bill.payer_id);

  return (
    <PageShell>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="min-w-0">
            <h1 className="type-title wrap-anywhere">{bill.name}</h1>
            {payer ? <p className="type-label wrap-anywhere">{fill(t.view.paid, { name: payer.name })}</p> : null}
            <p className="text-muted-foreground">{t.view.tip}: {bill.tip_percentage}%</p>
            {wholeDiscount > 0 ? <p className="text-muted-foreground">{t.view.billDiscount}: −{formatCurrency(wholeDiscount, t.locale)}</p> : null}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <PageLink className={buttonVariants({ variant: 'link' })} href="/">
              {t.view.home}
            </PageLink>
            {bill.is_organizer ? (
              <PageLink className={buttonVariants({ variant: 'link' })} href={`/b/${code}/edit`}>
                {t.view.edit}
              </PageLink>
            ) : null}
            <CopyButton code={code} t={t.copyLink} />
          </div>
        </div>

        {/* Unassigned warning banner */}
        <UnassignedWarning t={t} unassigned={unassigned} />

        {payer && bill.payment ? <HowToPay details={bill.payment} payer={payer.name} t={t.payment} /> : null}

        {/* Per-participant cards */}
        {participants.length === 0 ? (
          <p className="bg-card p-4 text-muted-foreground">{t.view.noParticipants}</p>
        ) : (
          participants.map(({ participant, subtotal, itemDiscounts, billDiscount, tip, share }) => (
            <div key={participant.participant_id} className="bg-card p-4">
              <p className="type-label wrap-anywhere">{participant.name}</p>
              <div className="type-receipt mt-2 space-y-1">
                <div className="flex justify-between text-muted-foreground">
                  <span>{t.view.subtotal}</span>
                  <span>{formatCurrency(subtotal, t.locale)}</span>
                </div>
                {itemDiscounts > 0 ? (
                  <div className="flex justify-between text-muted-foreground">
                    <span>{t.view.itemDiscounts}</span>
                    <span>−{formatCurrency(itemDiscounts, t.locale)}</span>
                  </div>
                ) : null}
                {billDiscount > 0 ? (
                  <div className="flex justify-between gap-4 text-muted-foreground">
                    <span>{t.view.billDiscount}</span>
                    <span>−{formatCurrency(billDiscount, t.locale)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between text-muted-foreground">
                  <span>{t.view.tipShare}</span>
                  <span>{formatCurrency(tip, t.locale)}</span>
                </div>
                <div className="type-receipt-strong mt-2 flex justify-between border-t border-dashed border-input pt-2">
                  <span>{t.view.total}</span>
                  <span>{formatCurrency(share, t.locale)}</span>
                </div>
              </div>
            </div>
          ))
        )}

      </div>
      <LanguageSwitch t={t} />
    </PageShell>
  );
}
