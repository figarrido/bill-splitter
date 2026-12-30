'use client';

import { useLoadingTexts } from '@/components/Loading';
import PageShell from '@/components/PageShell';
import RetryButton from '@/components/RetryButton';

/** A page that could not be read. What went wrong is in the server's log, never here. */
export default function ErrorPage({ retry }: { retry: () => void }) {
  const t = useLoadingTexts();
  return t ? (
    <PageShell className="items-center justify-center text-center">
      <h1 className="type-title text-balance">{t.failed}</h1>
      <p className="mt-2 mb-6 text-balance">{t.failedHint}</p>
      <RetryButton retry={retry} t={t} />
    </PageShell>
  ) : null;
}
