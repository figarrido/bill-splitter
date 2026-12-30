import { redirect } from 'next/navigation';

import { getBillByCode } from '@/actions/bill';
import { getParticipantsByBillId } from '@/actions/participant';
import BillEditor from '@/components/BillEditor';
import PageShell from '@/components/PageShell';
import { ErrorMessage } from '@/components/ui/message';
import { getDictionary } from '@/lib/language';
import { noIndex } from '@/lib/linkPreview';

export const metadata = noIndex;

interface EditBillPageProps {
  params: Promise<{ code: string }>;
}

export default async function EditBillPage({ params }: EditBillPageProps) {
  const { code } = await params;

  // Only its organizer can read the bill here. Anyone else sees the view link, which also answers "not found".
  const bill = await getBillByCode(code);
  if (!bill.ok) {
    redirect(`/b/${code}`);
  }
  const [participants, t] = await Promise.all([getParticipantsByBillId(bill.data.bill_id), getDictionary()]);
  if (!participants.ok) {
    return (
      <PageShell>
        <ErrorMessage boxed>{t.errors[participants.error]}</ErrorMessage>
      </PageShell>
    );
  }

  return <BillEditor initialBill={bill.data} initialParticipants={participants.data} t={t} />;
}
