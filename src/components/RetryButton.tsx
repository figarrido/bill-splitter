'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

import Button from '@/components/ui/button';
import { type Dictionary } from '@/dictionaries/es';

/** Reads the page again; or what `retry` says. */
export default function RetryButton({ t, retry }: { t: Dictionary['loading']; retry?: () => void }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Button loading={pending} variant="secondary" onClick={() => { startTransition(() => { (retry ?? router.refresh)(); }); }}>
      {pending ? t.retrying : t.retry}
    </Button>
  );
}
