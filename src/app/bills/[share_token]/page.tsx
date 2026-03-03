import Link from 'next/link';
import { notFound } from 'next/navigation';

import { getBillByShareToken } from '@/actions/bill';
import { getItemsWithAssigneesByBillId, getPeopleByBillId } from '@/actions/person';
import CopyButton from '@/components/CopyButton';
import { calculatePersonSubtotals, calculateTipShares, formatCurrency } from '@/utils/calculations';

interface SummaryPageProps {
  params: Promise<{ share_token: string }>;
}

export default async function SummaryPage({ params }: SummaryPageProps) {
  const { share_token } = await params;

  const billResult = await getBillByShareToken(share_token);
  if (!billResult.ok) {
    notFound();
  }
  const bill = billResult.data;

  const [peopleResult, itemsResult] = await Promise.all([
    getPeopleByBillId(bill.bill_id),
    getItemsWithAssigneesByBillId(bill.bill_id),
  ]);

  if (!peopleResult.ok || !itemsResult.ok) {
    notFound();
  }

  const people = peopleResult.data;
  const items = itemsResult.data;

  const billSubtotal = items.reduce((sum, i) => sum + i.price_cents * i.quantity, 0);
  const tipAmount = Math.round((bill.tip_percentage / 100) * billSubtotal);
  const personSubtotals = calculatePersonSubtotals(items, people);
  const tipShares = calculateTipShares(personSubtotals, billSubtotal, tipAmount);
  const hasUnassignedItems = items.some((i) => i.assignee_ids.length === 0);

  const rows = personSubtotals.map((pt, i) => ({
    person: pt.person,
    subtotal: pt.total_cents,
    tipShare: tipShares[i]?.total_cents ?? 0,
    total: pt.total_cents + (tipShares[i]?.total_cents ?? 0),
  }));

  return (
    <div className="min-h-screen bg-zinc-50 px-4 py-8">
      <div className="mx-auto max-w-2xl space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-zinc-900">{bill.name}</h1>
            <p className="text-sm text-zinc-500">Tip: {bill.tip_percentage}%</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              className="text-sm text-zinc-500 hover:text-zinc-700"
              href="/"
            >
              Home
            </Link>
            <Link
              className="text-sm text-zinc-500 hover:text-zinc-700"
              href={`/bills/${share_token}/edit`}
            >
              Edit bill
            </Link>
            <CopyButton shareToken={share_token} />
          </div>
        </div>

        {/* Unassigned warning banner */}
        {hasUnassignedItems ? (
          <div className="rounded border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-800">
            Some items are unassigned — totals may be incomplete.
          </div>
        ) : null}

        {/* Per-person cards */}
        {rows.length === 0 ? (
          <div className="rounded border border-zinc-200 bg-white p-4">
            <p className="text-sm text-zinc-500">No participants added yet.</p>
          </div>
        ) : (
          rows.map((row) => (
            <div
              key={row.person.person_id}
              className="rounded border border-zinc-200 bg-white p-4"
            >
              <p className="font-medium text-zinc-900">{row.person.name}</p>
              <div className="mt-2 space-y-1 text-sm">
                <div className="flex justify-between text-zinc-600">
                  <span>Subtotal</span>
                  <span>{formatCurrency(row.subtotal)}</span>
                </div>
                <div className="flex justify-between text-zinc-600">
                  <span>Tip share</span>
                  <span>{formatCurrency(row.tipShare)}</span>
                </div>
                <div className="mt-1 flex justify-between border-t border-zinc-100 pt-1 font-semibold text-zinc-900">
                  <span>Total</span>
                  <span>{formatCurrency(row.total)}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
