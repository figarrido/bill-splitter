'use client';

import { EllipsisVertical } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { deleteBill } from '@/actions/bill';
import { useWait } from '@/components/Loading';
import Button from '@/components/ui/button';
import { ErrorMessage } from '@/components/ui/message';
import { type Dictionary } from '@/dictionaries/es';
import { type ErrorCode } from '@/types/index';

interface BillMenuProps {
  billId: string;
  t: Dictionary;
}

export default function BillMenu({ billId, t }: BillMenuProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<ErrorCode>();
  const [deleting, setDeleting] = useState(false);
  const [deleted, setDeleted] = useState(false);
  useWait(deleted ? 'home' : undefined);

  function toggle(next: boolean) {
    setOpen(next);
    setConfirming(false);
    setError(undefined);
  }

  async function handleDelete() {
    setDeleting(true);
    const result = await deleteBill(billId);
    if (result.ok) {
      setDeleted(true);
      router.push('/');
    } else {
      setError(result.error);
      setDeleting(false);
    }
  }

  return (
    <div className="relative">
      <Button aria-expanded={open} aria-label={t.editor.options} variant="icon" onClick={() => { toggle(!open); }}>
        <EllipsisVertical aria-hidden size={20} />
      </Button>

      {open ? (
        <div className="absolute top-12 right-0 z-10 w-72 rounded-xl border border-border bg-popover p-2 text-popover-foreground shadow-float">
          {!confirming ? (
            <button
              className="type-label min-h-12 w-full rounded-lg px-3 text-left text-destructive transition-colors duration-150 ease-out hover:bg-accent active:bg-accent"
              type="button"
              onClick={() => { setConfirming(true); }}
            >
              {t.editor.delete}
            </button>
          ) : (
            <div className="p-2">
              <p className="type-label mb-3">{t.editor.confirmDelete}</p>
              {error ? <ErrorMessage className="mb-3">{t.errors[error]}</ErrorMessage> : null}
              <div className="flex gap-2">
                <Button className="flex-1" disabled={deleting} variant="secondary" onClick={() => { toggle(false); }}>
                  {t.editor.cancel}
                </Button>
                <Button className="flex-1" loading={deleting} variant="destructive" onClick={() => void handleDelete()}>
                  {deleting ? t.editor.deleting : t.editor.confirm}
                </Button>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
