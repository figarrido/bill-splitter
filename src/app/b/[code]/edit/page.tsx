import { redirect } from 'next/navigation';
import { Suspense } from 'react';

import { getBillByCode } from '@/actions/bill';
import { getItemsWithAssigneesByBillId, getParticipantsByBillId } from '@/actions/participant';
import BillEditor from '@/components/BillEditor';
import { EditSkeleton } from '@/components/Skeletons';
import { getDictionary } from '@/lib/language';
import { noIndex } from '@/lib/linkPreview';
import { soon } from '@/lib/soon';
import { type Bill } from '@/types/index';

export const metadata = noIndex;

interface EditBillPageProps {
  params: Promise<{ code: string }>;
}

export default async function EditBillPage({ params }: EditBillPageProps) {
  const { code } = await params;

  // Only its organizer can read the bill here. Anyone else sees the view link, which also answers "not found".
  const bill = await getBillByCode(code);
  if (!bill.ok) {
    if (bill.error === 'billNotFound') {
      redirect(`/b/${code}`);
    }
    throw new Error(bill.error);
  }
  const reading = readContents(bill.data.bill_id);
  const editor = <Editor bill={bill.data} reading={reading} />;
  if (await soon(reading)) {
    return editor;
  }
  const { loading } = await getDictionary();
  return (
    <Suspense fallback={<><p className="sr-only" role="status">{loading.label}</p><div aria-hidden><EditSkeleton /></div></>}>
      {editor}
    </Suspense>
  );
}

const readContents = (billId: string) => Promise.all([getParticipantsByBillId(billId), getItemsWithAssigneesByBillId(billId)]);

async function Editor({ bill, reading }: { bill: Bill; reading: ReturnType<typeof readContents> }) {
  const [participants, items] = await reading;
  if (!participants.ok || !items.ok) {
    throw new Error('unexpected');
  }
  return <BillEditor bill={bill} items={items.data} participants={participants.data} t={await getDictionary()} />;
}
