// B, "Tu parte": asks who you are, then shows only what you owe and how to pay it.
import { Bricolage_Grotesque } from "next/font/google";

import CopyTransfer from "./CopyTransfer";
import { bill, debtors, money, payer, pending, portion, shares, transfer } from "./data";
import type { ViewProps } from "./Prototype";

const display = Bricolage_Grotesque({ subsets: ["latin"] });

export default function VariantB({ me, setMe }: ViewProps) {
  const mine = shares.find((s) => s.id === me);

  if (!mine) {
    return (
      <div className={`${display.className} flex min-h-screen flex-col bg-[oklch(0.5_0.18_32)] px-5 pt-10 pb-28 text-white`}>
        <div className="mx-auto flex w-full max-w-lg flex-1 flex-col">
          <p className="text-lg">{bill.name}, {bill.date}</p>
          <h1 className="mt-3 text-5xl font-semibold tracking-tight">¿Quién eres?</h1>
          <ul className="mt-8 divide-y divide-white/30 border-y border-white/30">
            {shares.map((s) => (
              <li key={s.id}>
                <button className="min-h-16 w-full text-left text-3xl font-medium transition-[padding] duration-200 ease-out hover:pl-3 focus-visible:outline-2 focus-visible:outline-white" type="button" onClick={() => setMe(s.id)}>{s.name}</button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  const owes = !mine.isPayer && !mine.settled;
  return (
    <div className={`${display.className} min-h-screen bg-white pb-28 text-[oklch(0.24_0.03_32)]`}>
      <div className={`pt-6 pb-8 text-white ${owes ? "bg-[oklch(0.5_0.18_32)]" : "bg-[oklch(0.45_0.1_155)]"}`}>
        <div className="mx-auto max-w-lg px-5">
          <button className="min-h-11 underline underline-offset-4" type="button" onClick={() => setMe(null)}>No soy {mine.name}</button>
          <h1 className="mt-4 text-2xl font-medium text-balance">
            {mine.isPayer ? `${mine.name}, te deben` : mine.settled ? `${mine.name}, estás al día` : `${mine.name}, le debes a ${payer.name}`}
          </h1>
          <p className="mt-1 text-6xl font-semibold tracking-tight tabular-nums">{money(mine.isPayer ? pending : mine.share)}</p>
          {mine.settled ? <p className="mt-2 text-lg">Ya se los devolviste a {payer.name}.</p> : null}
        </div>
      </div>

      <div className="mx-auto max-w-lg px-5">
        {owes ? (
          <section className="pt-7">
            <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 text-[17px]">
              {transfer.map(([k, v]) => (<div key={k} className="contents"><dt className="text-[oklch(0.48_0.03_32)]">{k}</dt><dd className="font-medium">{v}</dd></div>))}
            </dl>
            <CopyTransfer amount={mine.share} className="mt-5 w-full rounded-full bg-[oklch(0.24_0.03_32)] text-lg text-white hover:bg-[oklch(0.33_0.04_32)]" />
          </section>
        ) : null}

        {mine.isPayer ? (
          <ul className="divide-y divide-[oklch(0.9_0.01_32)] pt-4 text-lg">
            {debtors.map((d) => (
              <li key={d.id} className="flex items-center justify-between py-3">
                <span className="font-medium">{d.name}</span>
                <span className={d.settled ? "text-[oklch(0.45_0.1_155)]" : "tabular-nums"}>{d.settled ? "Ya te devolvió" : money(d.share)}</span>
              </li>
            ))}
          </ul>
        ) : null}

        <section className="pt-10">
          <h2 className="text-2xl font-semibold">{mine.isPayer ? "Lo que consumiste" : "De dónde sale"}</h2>
          <ul className="mt-3 text-[17px]">
            {mine.lines.map((l) => (
              <li key={l.name} className="flex items-baseline justify-between gap-4 py-1.5">
                <span>{l.name} <span className="text-[oklch(0.48_0.03_32)]">{portion(l)}</span></span>
                <span className="tabular-nums">{money(l.amount)}</span>
              </li>
            ))}
            <li className="mt-2 flex justify-between border-t border-[oklch(0.85_0.02_32)] pt-3"><span>Tu parte del descuento</span><span className="tabular-nums">−{money(mine.discount)}</span></li>
            <li className="flex justify-between py-1.5"><span>Tu parte de la propina</span><span className="tabular-nums">{money(mine.tip)}</span></li>
            <li className="flex justify-between py-1.5 font-semibold"><span>Total</span><span className="tabular-nums">{money(mine.share)}</span></li>
          </ul>
        </section>
      </div>
    </div>
  );
}
