// A, "La boleta": the bill itself is the page. Tapping a name marks what that person had.
import CopyTransfer from "./CopyTransfer";
import { bill, billDiscount, items, money, participants, payer, shares, subtotal, tip, total, transfer } from "./data";
import type { ViewProps } from "./Prototype";

const names = (units: Record<string, number>) =>
  Object.keys(units).length === participants.length
    ? "Todos"
    : participants.filter((p) => units[p.id]).map((p) => (units[p.id] > 1 ? `${p.name} ×${units[p.id]}` : p.name)).join(", ");

export default function VariantA({ me, setMe }: ViewProps) {
  const mine = shares.find((s) => s.id === me);
  const row = "flex items-baseline justify-between gap-4";
  return (
    <div className="min-h-screen bg-[oklch(0.33_0.055_165)] px-4 pt-6 pb-28 text-[oklch(0.24_0.02_165)] selection:bg-[oklch(0.88_0.14_95)]">
      <div className="mx-auto max-w-md">
        <div className="flex flex-wrap gap-2 pb-5" role="group" aria-label="Ver lo de">
          {[{ id: null, name: "Todos" }, ...participants].map((p) => (
            <button
              key={p.name}
              aria-pressed={me === p.id}
              className="min-h-11 shrink-0 rounded-full px-4 text-[15px] font-medium text-white ring-1 ring-white/35 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white aria-pressed:bg-[oklch(0.88_0.14_95)] aria-pressed:text-[oklch(0.24_0.02_165)] aria-pressed:ring-0"
              type="button"
              onClick={() => setMe(p.id)}
            >
              {p.name}
            </button>
          ))}
        </div>

        <div className="bg-white px-5 pt-7 pb-9 [mask:conic-gradient(from_-45deg_at_bottom,#0000,#000_1deg_89deg,#0000_90deg)_50%_calc(100%+1px)/14px_100%_repeat-x]">
          <h1 className="text-center text-xl font-semibold text-balance">{bill.name}</h1>
          <p className="mt-1 text-center text-sm text-[oklch(0.46_0.02_165)]">{bill.place}, {bill.date}</p>

          <ul className="mt-6 border-t border-dashed border-[oklch(0.7_0.02_165)] pt-2 font-mono text-sm tabular-nums">
            {items.map((i) => {
              const part = me ? i.parts[me] : undefined;
              const off = me !== null && !part;
              return (
                <li key={i.name} className={`-mx-2 rounded px-2 py-2 transition-colors ${off ? "text-[oklch(0.68_0.01_165)]" : part ? "bg-[oklch(0.95_0.075_98)]" : ""}`}>
                  <div className={row}>
                    <span>{i.quantity} {i.name}</span>
                    <span className="font-medium">{money(part ?? i.net)}</span>
                  </div>
                  <div className={`${row} font-sans text-[13px] ${off ? "" : "text-[oklch(0.46_0.02_165)]"}`}>
                    <span>{names(i.units)}</span>
                    {part ? <span>de {money(i.net)}</span> : i.off ? <span>con {i.off}% de descuento</span> : null}
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="mt-2 space-y-1.5 border-t border-dashed border-[oklch(0.7_0.02_165)] pt-4 font-mono text-sm tabular-nums">
            <div className={row}><span>{mine ? `Lo de ${mine.name}` : "Consumo"}</span><span>{money(mine ? mine.had : subtotal - items.reduce((s, i) => s + i.gross - i.net, 0))}</span></div>
            <div className={row}><span>Descuento</span><span>−{money(mine ? mine.discount : billDiscount)}</span></div>
            <div className={row}><span>Propina {bill.tipPercentage}%</span><span>{money(mine ? mine.tip : tip)}</span></div>
            <div className={`${row} pt-2 text-xl font-semibold`}><span>{mine ? "Su parte" : "Total"}</span><span>{money(mine ? mine.share : total)}</span></div>
          </div>

          {mine ? null : (
            <ul className="mt-6 border-t border-dashed border-[oklch(0.7_0.02_165)] pt-4">
              {shares.map((s) => (
                <li key={s.id}>
                  <button className={`${row} -mx-2 min-h-11 w-[calc(100%+1rem)] items-center rounded px-2 text-left hover:bg-[oklch(0.96_0.01_165)]`} type="button" onClick={() => setMe(s.id)}>
                    <span className="font-medium">{s.name}<span className="ml-2 text-[13px] font-normal text-[oklch(0.46_0.02_165)]">{s.isPayer ? "pagó la cuenta" : s.settled ? "ya devolvió" : ""}</span></span>
                    <span className="font-mono text-sm font-medium tabular-nums">{money(s.share)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {mine?.isPayer || mine?.settled ? (
          <p className="mt-6 text-center text-white">{mine.isPayer ? `${mine.name} pagó la cuenta completa.` : `${mine.name} ya le devolvió a ${payer.name}.`}</p>
        ) : (
          <div className="mt-6 text-white">
            <h2 className="text-lg font-semibold">Transfiérele a {payer.name}</h2>
            <p className="mt-1 text-[15px] text-[oklch(0.88_0.03_165)]">{transfer.map(([, v]) => v).join(", ")}</p>
            <CopyTransfer amount={mine?.share} className="mt-4 w-full rounded-lg bg-[oklch(0.88_0.14_95)] text-[oklch(0.24_0.02_165)] hover:bg-[oklch(0.92_0.12_95)]" />
          </div>
        )}
      </div>
    </div>
  );
}
