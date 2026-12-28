"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

import { money, transfer } from "./data";

export default function CopyTransfer({ amount, className, label = "Copiar datos para transferir" }: { amount?: number; className: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    const lines = transfer.map(([k, v]) => `${k}: ${v}`);
    if (amount) lines.push(`Monto: ${money(amount)}`);
    await navigator.clipboard.writeText(lines.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <button className={`flex min-h-12 items-center justify-center gap-2 font-semibold ${className}`} type="button" onClick={() => void copy()}>
      {copied ? <Check size={18} /> : <Copy size={18} />}
      {copied ? "Copiados" : label}
    </button>
  );
}
