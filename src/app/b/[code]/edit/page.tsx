import { redirect } from 'next/navigation';

import { getBillByCode } from '@/actions/bill';
import { getItemsWithAssigneesByBillId, getParticipantsByBillId } from '@/actions/participant';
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
  const { bill_id } = bill.data;
  const [participants, items, t] = await Promise.all([
    getParticipantsByBillId(bill_id),
    getItemsWithAssigneesByBillId(bill_id),
    getDictionary(),
  ]);
  if (!participants.ok || !items.ok) {
    return (
      <PageShell>
        <ErrorMessage boxed>{t.errors.unexpected}</ErrorMessage>
      </PageShell>
    );
  }

  return <BillEditor bill={bill.data} items={items.data} participants={participants.data} t={t} />;
}
