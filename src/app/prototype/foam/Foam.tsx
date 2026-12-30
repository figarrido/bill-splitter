"use client";

import { Check, Copy, Minus, Pause, Play, Plus, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { type CSSProperties, useEffect, useState } from "react";

import { bill, items, money, participants, shares } from "./data";

const VERSIONS = { "2": "Antes", "a": "Efervescente", "b": "Espuma viva" } as Record<string, string>;
const SCREENS = { link: "Link", edit: "Editar", glass: "Vaso" } as Record<string, string>;
const mine = shares.find((s) => s.id === "javi")!;
const mono = { fontFamily: "var(--f-mono)" };
const display = { fontFamily: "var(--f-display)", fontWeight: 700 };

/** One block: the foam reaches the lower ones first, so it seems to rise through the page. */
const Sk = ({ w = "100%", h, y = 0, r, className = "" }: { w?: number | string; h: number; y?: number; r?: number; className?: string }) => (
  <div className={`sk ${className}`} style={{ width: w, height: h, "--h": `${h}px`, "--d": `${(1 - y) * 0.7}s`, borderRadius: r } as CSSProperties} />
);

const Bubbles = () => <>{[[6, 12, 0, 4], [18, 8, 1.4, 5], [31, 16, 2.3, 4.6], [44, 10, 0.6, 4.4], [57, 14, 3, 5.2], [68, 8, 1.8, 4.3], [80, 17, 1, 4.1], [93, 10, 2.6, 4.8]].map(([x, d, delay, t]) => <span key={x} className="bubble" style={{ left: `${x}%`, width: d, height: d, "--d": `${delay}s`, "--t": `${t}s` } as CSSProperties} />)}</>;

/** The same bubbles on every visit, spread by a fixed rule. Negative delays: some are already on their way. */
const Fizz = ({ n, pink = false, from = 0 }: { n: number; pink?: boolean; from?: number }) => (
  <div className="fizzbox">{Array.from({ length: n }, (_, j) => { const i = j + from; const k = (i * 0.618) % 1; const size = 5 + ((i * 7) % 5) * 4; return <span key={i} className="rise" style={{ left: `${3 + k * 94}%`, "--t": `${2.4 + ((i * 5) % 7) * 0.4}s`, "--d": `${-((i * 1.37) % 4)}s` } as CSSProperties}><i style={{ width: size, height: size, "--s": `${0.7 + (i % 4) * 0.25}s`, "--a": `${3 + (i % 3) * 3}px`, ...(pink && i % 4 === 1 && { "--c": "#fddbe0" }) } as CSSProperties} /></span>; })}</div>
);
const Crown = () => <div className="crown"><i className="back" style={{ "--w": "120px", "--x": "-30px", "--t": "2.3s" } as CSSProperties} /><i style={{ "--w": "88px", "--t": "1.6s", "--d": "-0.6s" } as CSSProperties} /></div>;
const lively = (v: string) => v === "a" || v === "b";
const Bye = ({ v }: { v: string }) => (lively(v) ? <div className="bye"><Crown /></div> : null);

const Wordmark = () => (
  <div className="flex items-end justify-between">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img alt="Splitner" height={62} src="/brand/wordmark.svg" width={200} />
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img alt="" height={70} src="/brand/mug-and-bottle.svg" width={109} />
  </div>
);
const Bar = ({ children }: { children: React.ReactNode }) => <div className="fixed inset-x-0 bottom-0 bg-[#0a231f] px-4 pt-3 pb-4 text-[#feeee1]"><div className="mx-auto flex min-h-14 max-w-[480px] items-center justify-between">{children}</div></div>;

function LinkLoading({ v }: { v: string }) {
  return (
    <div className="late">
      <div className="mt-4 flex flex-wrap gap-2">{[86, 92, 100, 84, 104, 88].map((w, i) => <Sk key={i} h={48} r={999} w={w} y={0.1} />)}</div>
      <div className={`${v === "2" ? "head" : ""} relative mt-8`}>
        {lively(v) ? <Crown /> : null}
        <div className="receipt torn on-card relative overflow-hidden bg-[#fffaf4] px-4 pt-6 pb-9">
          {v === "3" ? <div className="beer"><i /><b /></div> : null}
          {v === "2" ? <Bubbles /> : null}
          {lively(v) ? <Fizz n={v === "a" ? 30 : 16} pink={v === "a"} /> : null}
          <div className="relative flex flex-col items-center gap-2"><Sk h={26} w={230} y={0.25} /><Sk h={16} w={150} y={0.28} /></div>
          <div className="relative mt-6 space-y-5">
            {[62, 44, 48, 70, 58, 60].map((w, i) => <div key={i} className="space-y-2"><div className="flex justify-between"><Sk h={18} w={`${w}%`} y={0.35 + i * 0.09} /><Sk h={18} w={64} y={0.35 + i * 0.09} /></div><Sk h={14} w={`${w * 0.6}%`} y={0.38 + i * 0.09} /></div>)}
          </div>
        </div>
      </div>
      <Bar><div className="space-y-2"><div className="h-3.5 w-28 rounded bg-[#35504a]" /><div className="h-7 w-32 rounded bg-[#35504a]" /></div></Bar>
    </div>
  );
}

function LinkReady({ v }: { v: string }) {
  return (
    <div className="in">
      <div className="mt-4 flex flex-wrap gap-2">{["Todos", ...participants.map((p) => p.name)].map((n) => <span key={n} className="flex h-12 items-center gap-1.5 rounded-full px-4 font-extrabold" style={n === mine.name ? { background: "var(--pink-soft)", boxShadow: "inset 0 0 0 2px var(--ink)" } : { background: "var(--card)", boxShadow: "inset 0 0 0 1px var(--input)" }}>{n}{n === "Sofi" ? <Check size={18} /> : null}</span>)}</div>
      <div className="relative mt-8"><Bye v={v} /><div className="torn bg-[#fffaf4] px-4 pt-6 pb-9">
        <h1 className="text-center text-2xl" style={display}>{bill.name}</h1><p className="mt-1 text-center text-sm font-semibold text-[#526560]">{bill.date}</p>
        <ul className="mt-5 text-[15px]" style={mono}>{items.slice(0, 6).map((i) => { const part = i.parts[mine.id]; return <li key={i.name} className={`-mx-2 rounded-lg px-2 py-2 ${part ? "bg-[#fddbe0] font-bold" : "text-[#526560]"}`}><div className="flex justify-between gap-3"><span>{i.quantity} {i.name}</span><span>{money(part ?? i.net)}</span></div><div className="flex justify-between text-sm font-semibold text-[#526560]" style={{ fontFamily: "var(--f-sans)" }}><span>{participants.filter((p) => i.units[p.id]).map((p) => p.name).join(", ")}</span>{part ? <span>de {money(i.net)}</span> : null}</div></li>; })}</ul>
      </div></div>
      <Bar><div><p className="text-sm font-semibold text-[#d7c7ba]">Javi le debe a Diego</p><p className="text-[28px] leading-none font-bold" style={mono}>{money(mine.share)}</p></div><span className="flex h-12 items-center gap-2 rounded-xl bg-[#f77d88] px-4 font-extrabold text-[#0a231f]"><Copy size={20} />Copiar datos</span></Bar>
    </div>
  );
}

const field = "flex h-12 items-center rounded-xl bg-[#fffaf4] px-3 shadow-[inset_0_0_0_1px_#6e827d]";
function EditLoading({ v }: { v: string }) {
  return (
    <div className="late relative overflow-hidden pb-6">
      {v === "2" ? <Bubbles /> : null}
      {v === "a" ? <Fizz n={12} pink /> : null}
      <Sk h={30} w={240} y={0} />
      <div className="mt-6 space-y-4">{[0, 1, 2].map((i) => <div key={i} className={`relative ${v === "2" ? "head" : ""} ${lively(v) ? "pt-2" : ""}`}>{lively(v) ? <div className="absolute inset-x-0 top-2" style={{ "--swell": 1.1 } as CSSProperties}><Crown /></div> : null}<div className={`receipt relative overflow-hidden rounded-xl p-4 ${v === "3" ? "bg-[#fffaf4]" : ""}`} style={v === "3" ? {} : { background: "var(--card)" }}>{v === "3" ? <div className="beer" style={{ animationDelay: `${(2 - i) * 0.35}s` }}><i /><b /></div> : null}{lively(v) ? <Fizz from={i * 11} n={v === "a" ? 14 : 8} pink={v === "a"} /> : null}<div className="on-card relative space-y-3"><div className="flex justify-between"><Sk h={20} w="55%" y={0.2 + i * 0.25} /><Sk h={20} w={72} y={0.2 + i * 0.25} /></div><div className="flex gap-2">{[78, 86, 74].map((w) => <Sk key={w} h={44} r={999} w={w} y={0.3 + i * 0.25} />)}</div></div></div></div>)}</div>
      <div className="mt-6"><Sk h={48} r={12} y={1} /></div>
    </div>
  );
}
function EditReady() {
  return (
    <div className="in">
      <h1 className="text-2xl" style={display}>{bill.name}</h1>
      <div className="mt-6 space-y-4">{items.slice(0, 3).map((i) => <div key={i.name} className="rounded-xl bg-[#fffaf4] p-4"><div className="flex justify-between text-[15px] font-bold" style={mono}><span>{i.quantity} {i.name}</span><span>{money(i.net)}</span></div><div className="mt-3 flex flex-wrap gap-2">{participants.slice(0, 3).map((p) => <span key={p.id} className="flex h-11 items-center gap-1.5 rounded-full px-3 font-extrabold" style={i.units[p.id] ? { background: "var(--pink-soft)", boxShadow: "inset 0 0 0 2px var(--ink)" } : { boxShadow: "inset 0 0 0 1px var(--input)" }}>{i.units[p.id] ? <Check size={18} /> : <Plus size={18} />}{p.name}</span>)}</div></div>)}</div>
      <div className="mt-6 flex h-12 items-center justify-center rounded-xl bg-[#f77d88] font-extrabold shadow-[inset_0_0_0_2px_#0a231f]">Agregar ítem</div>
      <div className={`${field} mt-4 justify-between`} hidden><Minus /><Plus /></div>
    </div>
  );
}

function Glass() {
  return (
    <div className="late flex min-h-[70dvh] flex-col items-center justify-center gap-5">
      <svg aria-hidden className="glass" fill="none" height="120" viewBox="0 0 92 112" width="98">
        <defs><clipPath id="cup"><path d="M14 22h50l-5 76a6 6 0 0 1-6 6H25a6 6 0 0 1-6-6Z" /></clipPath></defs>
        <path d="M14 22h50l-5 76a6 6 0 0 1-6 6H25a6 6 0 0 1-6-6Z" fill="#fffaf4" />
        <g clipPath="url(#cup)"><g className="liquid"><path d="M8 34h62v74H8Z" fill="#fdb223" /><path d="M8 40V28c4-8 13-9 18-3 5-8 17-8 21 0 5-6 17-5 23 4v11c-6 6-12 3-15 0-5 6-13 6-17 0-5 6-12 6-16 0-4 5-10 5-14 0Z" fill="#fffaf4" />{[[28, 92, 0], [42, 96, 0.5], [50, 88, 0.9]].map(([x, y, d]) => <circle key={x} className="fizz" cx={x} cy={y} fill="#fffaf4" r="2.6" style={{ "--d": `${d}s` } as CSSProperties} />)}</g></g>
        <path d="M14 22h50l-5 76a6 6 0 0 1-6 6H25a6 6 0 0 1-6-6Z" stroke="#0a231f" strokeLinejoin="round" strokeWidth="5" /><path d="M63 38h9a12 12 0 0 1 12 12v18a12 12 0 0 1-12 12H61" stroke="#0a231f" strokeLinecap="round" strokeWidth="5" />
      </svg>
      <p className="text-lg font-extrabold">Un momento…</p>
    </div>
  );
}

export default function Foam({ v, s }: { v: string; s: string }) {
  const router = useRouter();
  const [round, setRound] = useState(0);
  const [hold, setHold] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(false);
    if (hold) return;
    const t = setTimeout(() => setReady(true), v === "3" ? 3600 : 3200);
    return () => clearTimeout(t);
  }, [v, s, round, hold]);
  const go = (to: { v?: string; s?: string }) => router.replace(`?v=${to.v ?? v}&s=${to.s ?? s}`, { scroll: false });
  const btn = "min-h-11 px-3 text-sm font-bold rounded-full aria-pressed:bg-white aria-pressed:text-black";
  const loading = !ready || s === "glass";
  return (
    <div className={`foam ${lively(v) ? `v${v === "a" ? "2x b1" : "2y b2"}` : `v${v}`}`} lang="es-CL">
      <div key={`${v}${s}${round}`} aria-busy={loading} className="mx-auto max-w-[480px] px-4 pt-6 pb-64">
        {s === "link" ? <Wordmark /> : null}
        {loading ? <p className="sr-only" role="status">Cargando</p> : null}
        {s === "glass" ? <Glass /> : s === "edit" ? (ready ? <EditReady /> : <EditLoading v={v} />) : ready ? <LinkReady v={v} /> : <LinkLoading v={v} />}
      </div>
      <div className="fixed bottom-28 left-1/2 z-50 w-[min(94vw,380px)] -translate-x-1/2 rounded-3xl bg-black p-1.5 text-white shadow-[0_6px_20px_rgb(0_0_0/0.45)] ring-1 ring-white/30">
        <div className="flex justify-between">{Object.entries(VERSIONS).map(([k, n]) => <button key={k} aria-pressed={v === k} className={btn} type="button" onClick={() => go({ v: k })}>{n}</button>)}</div>
        <div className="flex items-center justify-between">{Object.entries(SCREENS).map(([k, n]) => <button key={k} aria-pressed={s === k} className={btn} type="button" onClick={() => go({ s: k })}>{n}</button>)}
          <button aria-label="Otra vez" className={btn} type="button" onClick={() => setRound(round + 1)}><RotateCcw size={18} /></button>
          <button aria-label={hold ? "Dejar que cargue" : "Quedarse cargando"} aria-pressed={hold} className={btn} type="button" onClick={() => setHold(!hold)}>{hold ? <Play size={18} /> : <Pause size={18} />}</button></div>
      </div>
    </div>
  );
}
