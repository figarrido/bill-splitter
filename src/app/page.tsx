import Link from 'next/link';

import { getMyBills } from '@/actions/bill';
import CreateBillForm from '@/components/CreateBillForm';
import { sessionClient, userId } from '@/lib/supabase';

export default async function Home() {
  const [organizerId, bills] = await Promise.all([sessionClient().then(userId), getMyBills()]);

  return (
    <div className="min-h-screen bg-zinc-50 px-4 py-8">
      <div className="mx-auto max-w-md space-y-6">
        <h1 className="text-2xl font-semibold text-zinc-900">Bill Splitter</h1>

        {/* Create form — client island */}
        <div className="rounded-lg border border-zinc-200 bg-white p-4">
          <CreateBillForm signedIn={organizerId !== undefined} />
        </div>

        {!bills.ok ? (
          <p className="text-sm text-red-600" role="alert">We couldn&apos;t load your bills. Reload the page to try again.</p>
        ) : bills.data.length > 0 ? (
          <section aria-labelledby="your-bills" className="space-y-2">
            <h2 className="text-sm font-medium text-zinc-700" id="your-bills">Your bills</h2>
            <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
              {bills.data.map((bill) => (
                <li key={bill.bill_id}>
                  <Link className="block px-4 py-3 text-zinc-900 hover:bg-zinc-50" href={`/bills/${bill.share_token}/edit`}>
                    {bill.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}
