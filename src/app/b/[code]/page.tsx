import Link from 'next/link';
import { notFound } from 'next/navigation';

import CopyButton from '@/components/CopyButton';
import LanguageSwitch from '@/components/LanguageSwitch';
import { getDictionary } from '@/lib/language';
import { billMetadata, readBill } from '@/lib/linkPreview';
import { calculateShares, formatCurrency } from '@/utils/calculations';
import { plural } from '@/utils/text';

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
    notFound();
  }
  const bill = billResult.data;
  const { participants, hasUnassignedItems } = calculateShares(bill);

  return (
    <div className="min-h-screen bg-zinc-50 px-4 py-8">
      <div className="mx-auto max-w-2xl space-y-4">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-zinc-900">{bill.name}</h1>
            <p className="text-sm text-zinc-500">{t.view.tip}: {bill.tip_percentage}%</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              className="text-sm text-zinc-500 hover:text-zinc-700"
              href="/"
            >
              {t.view.home}
            </Link>
            {bill.is_organizer ? (
              <Link
                className="text-sm text-zinc-500 hover:text-zinc-700"
                href={`/b/${code}/edit`}
              >
                {t.view.edit}
              </Link>
            ) : null}
            <CopyButton code={code} t={t.copyLink} />
          </div>
        </div>

        {/* Unassigned warning banner */}
        {hasUnassignedItems ? (
          <div className="rounded border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-800">
            {plural(t.locale, bill.items.filter((i) => i.assignee_ids.length === 0).length, t.view.unassigned)}
          </div>
        ) : null}

        {/* Per-participant cards */}
        {participants.length === 0 ? (
          <div className="rounded border border-zinc-200 bg-white p-4">
            <p className="text-sm text-zinc-500">{t.view.noParticipants}</p>
          </div>
        ) : (
          participants.map(({ participant, subtotal, tip, share }) => (
            <div
              key={participant.participant_id}
              className="rounded border border-zinc-200 bg-white p-4"
            >
              <p className="font-medium text-zinc-900">{participant.name}</p>
              <div className="mt-2 space-y-1 text-sm">
                <div className="flex justify-between text-zinc-600">
                  <span>{t.view.subtotal}</span>
                  <span>{formatCurrency(subtotal, t.locale)}</span>
                </div>
                <div className="flex justify-between text-zinc-600">
                  <span>{t.view.tipShare}</span>
                  <span>{formatCurrency(tip, t.locale)}</span>
                </div>
                <div className="mt-1 flex justify-between border-t border-zinc-100 pt-1 font-semibold text-zinc-900">
                  <span>{t.view.total}</span>
                  <span>{formatCurrency(share, t.locale)}</span>
                </div>
              </div>
            </div>
          ))
        )}

        <LanguageSwitch t={t} />
      </div>
    </div>
  );
}
