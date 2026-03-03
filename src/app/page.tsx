import Link from 'next/link';

import { listBills } from '@/actions/bill';
import CreateBillForm from '@/components/CreateBillForm';

function formatBillDate(createdAt: string): string {
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(
    new Date(createdAt)
  );
}

export default async function Home() {
  const result = await listBills();
  const bills = result.ok ? result.data : [];

  return (
    <div className="min-h-screen bg-zinc-50 px-4 py-8">
      <div className="mx-auto max-w-md space-y-6">
        <h1 className="text-2xl font-semibold text-zinc-900">Bill Splitter</h1>

        {/* Create form — client island */}
        <div className="rounded-lg border border-zinc-200 bg-white p-4">
          <CreateBillForm />
        </div>

        {/* Bill list */}
        <div>
          <h2 className="mb-2 text-sm font-medium text-zinc-500">Recent bills</h2>
          {bills.length === 0 ? (
            <p className="text-sm text-zinc-400">No bills yet — create your first one above.</p>
          ) : (
            <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200 bg-white">
              {bills.map((bill) => (
                <li key={bill.bill_id}>
                  <Link
                    href={`/bills/${bill.share_token}/edit`}
                    className="flex items-center justify-between px-4 py-3 text-sm hover:bg-zinc-50"
                  >
                    <span className="font-medium text-zinc-900">{bill.name}</span>
                    <span className="text-zinc-400">{formatBillDate(bill.created_at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
