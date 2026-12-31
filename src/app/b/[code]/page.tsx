import { notFound } from 'next/navigation';

import SummaryView from '@/components/SummaryView';
import { getDictionary } from '@/lib/language';
import { billMetadata, readBill } from '@/lib/linkPreview';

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
    if (billResult.error === 'billNotFound') {
      notFound();
    }
    throw new Error(billResult.error);
  }
  return <SummaryView bill={billResult.data} code={code} t={t} />;
}
