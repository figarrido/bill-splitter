'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { createBill } from '@/actions/bill';
import { signIn } from '@/lib/signIn';

export default function CreateBillForm({ signedIn }: { signedIn: boolean }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // On opening the app, so creating the bill doesn't wait for it
  useEffect(() => {
    if (!signedIn) {
      void signIn();
    }
  }, [signedIn]);

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!name.trim()) {
      setError('Bill name is required');
      return;
    }

    setError('');
    setLoading(true);

    const session = signedIn ? { ok: true as const } : await signIn();
    const result = session.ok ? await createBill(name.trim()) : session;

    if (result.ok) {
      router.push(`/bills/${result.data.share_token}/edit`);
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
          Bill name
        </label>
        <input
          className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-500 disabled:opacity-50"
          disabled={loading}
          id="bill-name"
          placeholder="e.g. Dinner at La Mar"
          type="text"
          value={name}
          onChange={(e) => { setName(e.target.value); }}
        />
        {error ? (
          <p className="mt-1 text-sm text-red-600">{error}</p>
        ) : null}
      </div>
      <button
        className="w-full rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50"
        disabled={loading}
        type="submit"
      >
        {loading ? 'Creating…' : 'Create Bill'}
      </button>
    </form>
  );
}
