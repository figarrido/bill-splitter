import CreateBillForm from '@/components/CreateBillForm';

export default function Home() {
  return (
    <div className="min-h-screen bg-zinc-50 px-4 py-8">
      <div className="mx-auto max-w-md space-y-6">
        <h1 className="text-2xl font-semibold text-zinc-900">Bill Splitter</h1>

        {/* Create form — client island */}
        <div className="rounded-lg border border-zinc-200 bg-white p-4">
          <CreateBillForm />
        </div>
      </div>
    </div>
  );
}
