// C, "La mesa": the whole group at once, who has paid back and who hasn't. Rows open in place.
import { Check, ChevronDown } from "lucide-react";

import CopyTransfer from "./CopyTransfer";
import { bill, debtors, money, payer, pending, portion, shares, total, transfer } from "./data";
import type { ViewProps } from "./Prototype";

const owed = debtors.reduce((s, d) => s + d.share, 0);

export default function VariantC({ me, setMe }: ViewProps) {
  const ordered = [...debtors].sort((a, b) => Number(!!a.settled) - Number(!!b.settled) || b.share - a.share);
  const waiting = ordered.filter((d) => !d.settled).length;
  const rows = [...ordered, shares.find((s) => s.isPayer)!];
  return (
    <div className="min-h-screen bg-[oklch(0.21_0.025_270)] px-5 pt-8 pb-28 text-[oklch(0.95_0.008_270)]">
      <div className="mx-auto max-w-5xl md:grid md:grid-cols-[1fr_20rem] md:gap-14">
        <div>
          <h1 className="text-2xl font-semibold">{bill.name}</h1>
          <p className="mt-1 text-[oklch(0.76_0.02_270)]">{payer.name} pagó {money(total)} en {bill.place}</p>

          <p className="mt-7 text-lg">Faltan <strong className="font-semibold text-[oklch(0.84_0.13_75)] tabular-nums">{money(pending)}</strong> de {waiting} personas</p>
          <div aria-hidden className="mt-3 flex h-9 gap-1">
            {ordered.map((d) => (
              <div key={d.id} className={`grid min-w-0 place-items-center rounded-sm text-[13px] font-medium ${d.settled ? "bg-[oklch(0.78_0.13_160)] text-[oklch(0.2_0.04_160)]" : "bg-[oklch(0.33_0.03_270)]"}`} style={{ flexGrow: d.share / owed, flexBasis: 0 }}>{d.name}</div>
            ))}
          </div>

          <ul className="mt-7 divide-y divide-[oklch(0.34_0.025_270)] border-y border-[oklch(0.34_0.025_270)]">
            {rows.map((s) => {
              const open = me === s.id;
              return (
                <li key={s.id}>
                  <button aria-expanded={open} className="flex min-h-16 w-full items-center gap-3 text-left hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-[oklch(0.84_0.13_75)]" type="button" onClick={() => setMe(open ? null : s.id)}>
                    <span className="flex-1">
                      <span className="block text-lg font-medium">{s.name}</span>
                      <span className={`flex items-center gap-1 text-sm ${s.settled ? "text-[oklch(0.78_0.13_160)]" : "text-[oklch(0.76_0.02_270)]"}`}>
                        {s.settled ? <Check size={15} /> : null}{s.isPayer ? "Pagó la cuenta" : s.settled ? "Ya devolvió" : "Pendiente"}
                      </span>
                    </span>
                    <span className="text-lg font-semibold tabular-nums">{money(s.share)}</span>
                    <ChevronDown className={`text-[oklch(0.76_0.02_270)] transition-transform duration-200 ${open ? "rotate-180" : ""}`} size={18} />
                  </button>
                  {open ? (
                    <ul className="pr-8 pb-5 text-[15px] text-[oklch(0.86_0.012_270)]">
                      {s.lines.map((l) => (<li key={l.name} className="flex justify-between gap-4 py-1"><span>{l.name} <span className="text-[oklch(0.72_0.02_270)]">{portion(l)}</span></span><span className="tabular-nums">{money(l.amount)}</span></li>))}
                      <li className="flex justify-between py-1"><span>Descuento</span><span className="tabular-nums">−{money(s.discount)}</span></li>
                      <li className="flex justify-between py-1"><span>Propina {bill.tipPercentage}%</span><span className="tabular-nums">{money(s.tip)}</span></li>
                    </ul>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>

        <aside className="pt-9 md:sticky md:top-8 md:self-start md:pt-0">
          <h2 className="text-lg font-semibold">Para devolverle a {payer.name}</h2>
          <dl className="mt-3 space-y-2">
            {transfer.map(([k, v]) => (<div key={k} className="flex justify-between gap-4"><dt className="text-[oklch(0.76_0.02_270)]">{k}</dt><dd className="text-right">{v}</dd></div>))}
          </dl>
          <CopyTransfer className="mt-5 w-full rounded-lg bg-[oklch(0.84_0.13_75)] text-[oklch(0.22_0.04_75)] hover:bg-[oklch(0.89_0.11_75)]" />
        </aside>
      </div>
    </div>
  );
}
