import Link from 'next/link';

export default function NotFoundMessage({ title, hint, home }: { title: string; hint: string; home: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50">
      <div className="w-full max-w-sm rounded-lg border border-zinc-200 bg-white p-8 text-center shadow-sm">
        <h1 className="mb-2 text-xl font-semibold text-zinc-900">{title}</h1>
        <p className="mb-6 text-sm text-zinc-500">{hint}</p>
        <Link
          className="inline-block rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
          href="/"
        >
          {home}
        </Link>
      </div>
    </div>
  );
}
