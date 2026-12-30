import { ChevronRight } from 'lucide-react';
import Image, { type StaticImageData } from 'next/image';
import Link from 'next/link';

import { getMyBills } from '@/actions/bill';
import CreateBillForm from '@/components/CreateBillForm';
import LanguageSwitch from '@/components/LanguageSwitch';
import PageShell from '@/components/PageShell';
import { ErrorMessage } from '@/components/ui/message';
import { getDictionary } from '@/lib/language';
import { sessionClient, userId } from '@/lib/supabase';
import { formatDate } from '@/utils/text';

import mascots from '../../public/brand/mug-and-bottle.svg';
import wordmark from '../../public/brand/wordmark.svg';

export default async function Home() {
  const t = await getDictionary();
  const [organizerId, bills] = await Promise.all([sessionClient().then(userId), getMyBills()]);

  const none = bills.ok && bills.data.length === 0;

  return (
    <PageShell>
      <header className="flex flex-col items-center gap-1">
        <h1>
          <Image alt="Splitner" className="h-auto w-60" height={74} loading="eager" src={wordmark as StaticImageData} width={240} />
        </h1>
        <Image alt="" className="h-auto w-70" height={180} loading="eager" src={mascots as StaticImageData} width={280} />
      </header>

      {none ? (
        <div className="mt-6 space-y-2 text-center">
          <h2 className="type-heading text-balance">{t.home.empty}</h2>
          <p className="text-balance">{t.home.emptyHint}</p>
        </div>
      ) : null}

      <div className="mt-6">
        <CreateBillForm errors={t.errors} signedIn={organizerId !== undefined} t={t.createBill} />
      </div>

      {!bills.ok ? (
        <ErrorMessage boxed className="mt-8">{t.home.loadFailed}</ErrorMessage>
      ) : none ? null : (
        <section aria-labelledby="your-bills" className="mt-8">
          <h2 className="type-heading mb-3" id="your-bills">{t.home.yourBills}</h2>
          <ul className="divide-y divide-border rounded-lg border border-input bg-card">
            {bills.data.map((bill) => (
              <li key={bill.bill_id} className="group">
                <Link
                  className="flex items-center gap-1 px-4 py-3 transition-colors duration-150 ease-out group-first:rounded-t-lg group-last:rounded-b-lg hover:bg-accent active:bg-accent"
                  href={`/b/${bill.code}/edit`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="type-label line-clamp-3 wrap-anywhere">{bill.name}</span>
                    <span className="type-small block text-muted-foreground">{formatDate(bill.created_at, t.locale)}</span>
                  </span>
                  <ChevronRight aria-hidden className="shrink-0" size={20} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <LanguageSwitch t={t} />
    </PageShell>
  );
}
