// Today's page (src/app/bills/[share_token]/page.tsx) with the sample data, to compare against.
import { bill, money, shares } from "./data";

export default function Current() {
  return (
    <div className="min-h-screen bg-zinc-50 px-4 py-8 pb-28">
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-zinc-900">{bill.name}</h1>
            <p className="text-sm text-zinc-500">Tip: {bill.tipPercentage}%</p>
          </div>
          <div className="flex shrink-0 items-center gap-2 text-sm text-zinc-500">
            <span>Home</span><span>Edit bill</span>
            <span className="rounded border border-zinc-300 bg-white px-3 py-1.5 text-zinc-700">Copy link</span>
          </div>
        </div>
        {shares.map((s) => (
          <div key={s.id} className="rounded border border-zinc-200 bg-white p-4">
            <p className="font-medium text-zinc-900">{s.name}</p>
            <div className="mt-2 space-y-1 text-sm">
              <div className="flex justify-between text-zinc-600"><span>Subtotal</span><span>{money(s.had - s.discount)}</span></div>
              <div className="flex justify-between text-zinc-600"><span>Tip share</span><span>{money(s.tip)}</span></div>
              <div className="mt-1 flex justify-between border-t border-zinc-100 pt-1 font-semibold text-zinc-900"><span>Total</span><span>{money(s.share)}</span></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
