import Link from 'next/link';

import { getMyBills } from '@/actions/bill';
import CreateBillForm from '@/components/CreateBillForm';
import LanguageSwitch from '@/components/LanguageSwitch';
import { getDictionary } from '@/lib/language';
import { sessionClient, userId } from '@/lib/supabase';

export default async function Home() {
  const t = await getDictionary();
  const [organizerId, bills] = await Promise.all([sessionClient().then(userId), getMyBills()]);

  return (
    <div className="min-h-screen bg-zinc-50 px-4 py-8">
      <div className="mx-auto max-w-md space-y-6">
        <h1 className="text-2xl font-semibold text-zinc-900">Splitner</h1>

        {/* Create form — client island */}
        <div className="rounded-lg border border-zinc-200 bg-white p-4">
          <CreateBillForm errors={t.errors} signedIn={organizerId !== undefined} t={t.createBill} />
        </div>

        {!bills.ok ? (
          <p className="text-sm text-red-600" role="alert">{t.home.loadFailed}</p>
        ) : bills.data.length > 0 ? (
          <section aria-labelledby="your-bills" className="space-y-2">
            <h2 className="text-sm font-medium text-zinc-700" id="your-bills">{t.home.yourBills}</h2>
            <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
              {bills.data.map((bill) => (
                <li key={bill.bill_id}>
                  <Link className="block px-4 py-3 text-zinc-900 hover:bg-zinc-50" href={`/b/${bill.code}/edit`}>
                    {bill.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <LanguageSwitch t={t} />
      </div>
    </div>
  );
}
