import { Suspense } from 'react';

import { getMyBills } from '@/actions/bill';
import CreateBillForm from '@/components/CreateBillForm';
import HomeHeader from '@/components/HomeHeader';
import LanguageSwitch from '@/components/LanguageSwitch';
import Mascots from '@/components/Mascots';
import MyBills, { NoBills } from '@/components/MyBills';
import PageShell from '@/components/PageShell';
import { BillListSkeleton } from '@/components/Skeletons';
import { type Dictionary } from '@/dictionaries/es';
import { getDictionary } from '@/lib/language';
import { soon } from '@/lib/soon';
import { sessionClient, userId } from '@/lib/supabase';

export default async function Home() {
  const t = await getDictionary();
  const reading = getMyBills();
  const [organizerId, bills] = await Promise.all([sessionClient().then(userId), soon(reading)]);

  const none = bills?.ok && bills.data.length === 0;

  return (
    // On a narrow phone the mascots come in from past its edges
    <PageShell className="overflow-x-clip">
      <HomeHeader><Mascots /></HomeHeader>

      {none ? <NoBills t={t} /> : null}

      <div className="mt-6">
        <CreateBillForm errors={t.errors} signedIn={organizerId !== undefined} t={t.createBill} />
      </div>

      {!bills ? (
        <Suspense fallback={<><p className="sr-only" role="status">{t.loading.label}</p><div aria-hidden><BillListSkeleton /></div></>}>
          <LateBills reading={reading} t={t} />
        </Suspense>
      ) : none ? null : <MyBills bills={bills} t={t} />}

      <LanguageSwitch t={t} />
    </PageShell>
  );
}

/** With no bills, it says so where the skeleton was: above, it would push the form down. */
async function LateBills({ reading, t }: { reading: ReturnType<typeof getMyBills>; t: Dictionary }) {
  const bills = await reading;
  return bills.ok && bills.data.length === 0 ? <NoBills t={t} /> : <MyBills bills={bills} t={t} />;
}
