// PROTOTYPE, throwaway. Invented bill, following the rules in the grill's GLOSSARY.md.
import { formatCurrency } from "@/utils/calculations";

export const money = formatCurrency;

export type Participant = { id: string; name: string; settled?: boolean };

export const bill = {
  name: "Cumpleaños de Cata",
  place: "Bar La Esquina",
  date: "sábado 26 de diciembre",
  tipPercentage: 10,
  discount: { label: "10% con tope de $8.000", percentage: 10, cap: 8000 },
  payerId: "diego",
};

export const transfer: [string, string][] = [
  ["Nombre", "Diego Ejemplo Soto"],
  ["RUT", "11.111.111-1"],
  ["Banco", "Banco de Ejemplo"],
  ["Cuenta", "Vista 0000123456"],
  ["Correo", "diego@example.com"],
];

export const participants: Participant[] = [
  { id: "cata", name: "Cata" },
  { id: "diego", name: "Diego" },
  { id: "javi", name: "Javi" },
  { id: "martin", name: "Martín" },
  { id: "sofi", name: "Sofi", settled: true },
];

type Item = { name: string; price: number; quantity: number; off?: number; units: Record<string, number> };

const rawItems: Item[] = [
  { name: "Tabla para compartir", price: 18900, quantity: 1, units: { cata: 1, diego: 1, javi: 1, martin: 1, sofi: 1 } },
  { name: "Schop 500 cc", price: 4500, quantity: 6, units: { diego: 2, javi: 2, martin: 2 } },
  { name: "Pisco sour", price: 5900, quantity: 3, off: 30, units: { cata: 2, sofi: 1 } },
  { name: "Hamburguesa de la casa", price: 9800, quantity: 2, units: { diego: 1, martin: 1 } },
  { name: "Papas fritas grandes", price: 6500, quantity: 1, units: { cata: 1, javi: 1, martin: 1 } },
  { name: "Ensalada de quínoa", price: 8200, quantity: 1, units: { sofi: 1 } },
  { name: "Limonada", price: 3200, quantity: 2, units: { javi: 1, sofi: 1 } },
  { name: "Torta de chocolate", price: 4900, quantity: 2, units: { cata: 1, javi: 1 } },
];

/** Splits an amount by weight in whole pesos; the leftover pesos go one by one to the first with a part. */
function split(amount: number, weights: Record<string, number>): Record<string, number> {
  const entries = Object.entries(weights).filter(([, w]) => w > 0);
  const sum = entries.reduce((s, [, w]) => s + w, 0);
  const parts = Object.fromEntries(entries.map(([id, w]) => [id, Math.floor((amount * w) / sum)]));
  let left = amount - Object.values(parts).reduce((s, p) => s + p, 0);
  for (const [id] of entries) if (left-- > 0) parts[id] += 1;
  return parts;
}

export const items = rawItems.map((item) => {
  const gross = item.price * item.quantity;
  const net = gross - Math.round((gross * (item.off ?? 0)) / 100);
  const units = Object.values(item.units).reduce((s, u) => s + u, 0);
  return { ...item, gross, net, totalUnits: units, parts: split(net, item.units), grossParts: split(gross, item.units) };
});

const sumFor = (id: string, key: "parts" | "grossParts") => items.reduce((s, i) => s + (i[key][id] ?? 0), 0);
const by = (key: "parts" | "grossParts") => Object.fromEntries(participants.map((p) => [p.id, sumFor(p.id, key)]));

export const subtotal = items.reduce((s, i) => s + i.gross, 0);
const netItems = items.reduce((s, i) => s + i.net, 0);
export const billDiscount = Math.min(Math.round((netItems * bill.discount.percentage) / 100), bill.discount.cap);
export const tip = Math.round((subtotal * bill.tipPercentage) / 100);
export const total = netItems - billDiscount + tip;

const discountParts = split(billDiscount, by("parts"));
const tipParts = split(tip, by("grossParts"));

export const shares = participants.map((p) => {
  const lines = items
    .filter((i) => i.parts[p.id])
    .map((i) => ({ name: i.name, amount: i.parts[p.id], units: i.units[p.id], totalUnits: i.totalUnits, off: i.off, shared: i.quantity === 1 && i.totalUnits > 1 }));
  const had = sumFor(p.id, "parts");
  return { ...p, lines, had, discount: discountParts[p.id], tip: tipParts[p.id], share: had - discountParts[p.id] + tipParts[p.id], isPayer: p.id === bill.payerId };
});
export type Share = (typeof shares)[number];

if (shares.reduce((s, p) => s + p.share, 0) !== total) throw new Error("shares don't add up to the bill");

export const payer = shares.find((p) => p.isPayer)!;
export const debtors = shares.filter((p) => !p.isPayer);
export const pending = debtors.filter((p) => !p.settled).reduce((s, p) => s + p.share, 0);

/** "2 de 6", "entre 5" or nothing when it was all theirs. */
export function portion(line: Share["lines"][number]): string {
  if (line.shared) return `entre ${line.totalUnits}`;
  return line.units === line.totalUnits ? "" : `${line.units} de ${line.totalUnits}`;
}
