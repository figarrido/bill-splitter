'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';

import { createBill } from '@/actions/bill';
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
    <form noValidate className="space-y-3" onSubmit={handleSubmit}>
      <div className="space-y-1">
        <label
          className="block text-sm font-medium text-zinc-700"
          htmlFor="bill-name"
        >
          {t.name}
        </label>
        <input
          className="w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-zinc-500 disabled:opacity-50"
          disabled={loading}
          id="bill-name"
          placeholder={t.placeholder}
          type="text"
          value={name}
          onChange={(e) => { setName(e.target.value); }}
        />
        {error ? (
          <p className="mt-1 text-sm text-red-600" role="alert">{errors[error]}</p>
        ) : null}
      </div>
      {/* The check comes after the button, so that Tab goes from one to the other */}
      <div>
        <button
          className="w-full rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50"
          disabled={loading}
          type="submit"
        >
          {loading ? t.creating : t.submit}
        </button>
        <p className="text-sm text-zinc-700 not-empty:my-3" role="status">
          {waiting ? t.waiting : null}
        </p>
        <div ref={checkRef} />
      </div>
    </form>
  );
}
