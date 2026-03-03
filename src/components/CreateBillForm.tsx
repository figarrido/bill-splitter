'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createBill } from '@/actions/bill';

export default function CreateBillForm() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!name.trim()) {
      setError('Bill name is required');
      return;
    }

    setError('');
    setLoading(true);

    const result = await createBill(name.trim());

    if (result.ok) {
      router.push('/bills/' + result.data.share_token + '/edit');
    } else {
      setError(result.error);
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3">
      <div className="space-y-1">
        <label
          htmlFor="bill-name"
          className="block text-sm font-medium text-zinc-700"
        >
          Bill name
        </label>
        <input
          id="bill-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Dinner at La Mar"
          disabled={loading}
          className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-500 disabled:opacity-50"
        />
        {error ? (
          <p className="mt-1 text-sm text-red-600">{error}</p>
        ) : null}
      </div>
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50"
      >
        {loading ? 'Creating…' : 'Create Bill'}
      </button>
    </form>
  );
}
