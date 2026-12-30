'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';

import { createBill } from '@/actions/bill';
import { useWait } from '@/components/Loading';
import Button from '@/components/ui/button';
import Input from '@/components/ui/input';
import { ErrorMessage } from '@/components/ui/message';
import { type Dictionary } from '@/dictionaries/es';
import { signIn } from '@/lib/signIn';
import { type ErrorCode } from '@/types/index';

interface CreateBillFormProps {
  signedIn: boolean;
  t: Dictionary['createBill'];
  errors: Dictionary['errors'];
}

export default function CreateBillForm({ signedIn, t, errors }: CreateBillFormProps) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [error, setError] = useState<ErrorCode>();
  const [loading, setLoading] = useState(false);
  const [waiting, setWaiting] = useState(false);
  // Never over the check, which may ask the person to answer it
  useWait(loading && !waiting ? 'glass' : undefined);
  const checkRef = useRef<HTMLDivElement>(null);

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const checkBox = checkRef.current;
    if (!checkBox) {
      return;
    }

    if (!name.trim()) {
      setError('emptyBillName');
      return;
    }

    setError(undefined);
    setLoading(true);

    // Only now: bots open the home page too, and each would leave a user
    const session = signedIn ? { ok: true as const } : await signIn(checkBox, setWaiting);
    setWaiting(false);
    const result = session.ok ? await createBill(name.trim()) : session;

    if (result.ok) {
      router.push(`/b/${result.data.code}/edit`);
    } else {
      setError(result.error);
      setLoading(false);
    }
  }

  return (
    <form noValidate className="space-y-4" onSubmit={handleSubmit}>
      <div className="space-y-2">
        <label className="type-label block" htmlFor="bill-name">
          {t.name}
        </label>
        <Input
          aria-describedby={error ? 'bill-name-error' : undefined}
          aria-invalid={error === 'emptyBillName'}
          disabled={loading}
          id="bill-name"
          placeholder={t.placeholder}
          type="text"
          value={name}
          onChange={(e) => { setName(e.target.value); }}
        />
        {error ? <ErrorMessage id="bill-name-error">{errors[error]}</ErrorMessage> : null}
      </div>
      {/* The check comes after the button, so that Tab goes from one to the other */}
      <div>
        <Button className="w-full" loading={loading} type="submit">
          {loading ? t.creating : t.submit}
        </Button>
        <p className="not-empty:my-3" role="status">
          {waiting ? t.waiting : null}
        </p>
        <div ref={checkRef} />
      </div>
    </form>
  );
}
