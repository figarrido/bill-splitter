import { givenOf, splitParts } from "@/utils/split";

import type { BillDiscount, BillShares, BillToSplit, Discount, ItemAmounts, ParticipantShare } from "@/types/index";

/** Pesos in a dictionary's `locale`: "$23.656" in Spanish, "CLP 23,656" in English, where "$" would read as dollars. */
export function formatCurrency(amount: number, locale: string): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency: "CLP", maximumFractionDigits: 0 }).format(amount);
}

/** `part` of `outOf` of an amount, on its own, to the nearest peso, half up: what an item costs somebody while it is assigned. */
export function partOf(amount: number, part: bigint, outOf: bigint): number {
  return Number((BigInt(amount) * part * BigInt(2) + outOf) / (outOf * BigInt(2)));
}

/** What a participant has paid the payer back, or null when nobody marked it. The payer pays nobody back. */
export function paidBack({ participant }: ParticipantShare, payerId?: string | null): number | null {
  return participant.participant_id === payerId ? null : participant.settled_amount ?? null;
}

/** What a participant still has to pay back. More than zero for whoever settled a share that has grown since. */
export function stillOwed(part: ParticipantShare, payerId?: string | null): number {
  return Math.max(0, part.share - (paidBack(part, payerId) ?? 0));
}

export function isSettled(part: ParticipantShare, payerId?: string | null): boolean {
  return paidBack(part, payerId) !== null && stillOwed(part, payerId) === 0;
}

/** A percentage of an amount, to the nearest peso, half up. Whole numbers until the end: 0.29 × 50 falls short of 14.5. */
function percentOf(amount: number, percentage: number): number {
  return Math.floor((amount * percentage + 50) / 100);
}

/** What a discount takes off an amount: never more than all of it. */
function discountOn(amount: number, { discount_percentage, discount_amount }: Discount): number {
  return Math.min(amount, discount_amount ?? percentOf(amount, discount_percentage ?? 0));
}

/** Whether every value given is one the database takes. Which ones go together is for it to say. */
export function isValidDiscount(discount: BillDiscount): boolean {
  const { discount_percentage, discount_amount, discount_cap } = discount;
  return (discount_percentage ?? 0) <= 100 && [discount_percentage, discount_amount, discount_cap].every((value) => value == null || (Number.isInteger(value) && value >= 0));
}

const sum = (amounts: number[]) => amounts.reduce((total, amount) => total + amount, 0);

/** Adds `left` to the first value or, when it takes away, to as many as it needs: none goes below zero. */
function settle(values: number[], left: number): number[] {
  return values.map((value) => {
    const taken = Math.max(left, -value);
    left -= taken;
    return value + taken;
  });
}

/**
 * Computes every amount of a bill: each participant's part of each item, of the discounts and of the tip, their share,
 * what is pending, and the totals.
 *
 * In this order:
 * 1. Split: each assignee's part of an item's amount (price × quantity). Equally; or by units, each worth one of the
 *    quantity; or by portions, each one of the quantity split equally among its own people. With more units or portions
 *    given than the quantity, in proportion to them.
 * 2. Item discount: off the item's whole amount, never more than it, and split in the same way. What is left is its cost.
 * 3. Bill discount: an amount, or a percentage of what the items cost, up to its cap; never more than they cost. Spread
 *    in proportion to each participant's cost.
 * 4. Tip: a percentage of the subtotal, which is before any discount. Spread in proportion to each participant's items
 *    before discounts.
 * 5. Rounding: until here the bill's own amounts are whole pesos and the parts are exact fractions. Each share is then
 *    rounded to the nearest peso, half up, and the payer takes the difference; with no payer, or one who owes nothing,
 *    whoever has the largest share, ties by name. Nobody goes below zero: what they can't take, the next largest does.
 *
 * What nobody had, a whole item or some of its quantity, keeps its part of the discounts and of the tip. All of it is
 * pending, in nobody's share: the shares plus the pending amount are always the bill's total.
 *
 * The parts add up to the share. They are rounded by running total, so each is within a peso of its exact amount and
 * one with no fraction stays as it is. The payer's difference goes to their tip; with none, to their bill discount;
 * with neither, to an item, first one that was split.
 */
export function calculateShares({ items, participants, tip_percentage, discount_cap, payer_id, ...discount }: BillToSplit): BillShares {
  const amounts = items.map((item): ItemAmounts => {
    const amount = item.price * item.quantity;
    const off = discountOn(amount, item);
    return { item_id: item.item_id, amount, discount: off, cost: amount - off };
  });
  const subtotal = sum(amounts.map((item) => item.amount));
  const itemDiscounts = sum(amounts.map((item) => item.discount));
  const cost = subtotal - itemDiscounts;
  const billDiscount = Math.min(discountOn(cost, discount), discount_cap ?? Infinity);
  const tip = percentOf(subtotal, tip_percentage);
  const total = cost - billDiscount + tip;

  const splits = items.map(splitParts);
  // Every fraction below is a whole number of 1 / whole pesos, a denominator they all share, so none is ever approximate
  const allParts = splits.reduce((product, { outOf }) => product * outOf, BigInt(1));
  const costOr1 = BigInt(cost || 1);
  const subtotalOr1 = BigInt(subtotal || 1);
  const whole = allParts * costOr1 * subtotalOr1;
  const round = (exact: bigint) => Number((exact * BigInt(2) + whole) / (whole * BigInt(2)));

  const parts = participants.map((participant) => {
    const had = splits.flatMap(({ of, outOf }, i) => {
      const part = of.get(participant.participant_id);
      return part === undefined ? [] : [{ ...amounts[i], part: (part * whole) / outOf }];
    });
    let exact = BigInt(0);
    /** Adds a line to the exact share. Returns what it adds to the rounded one. */
    function add(line: bigint): number {
      const before = round(exact);
      exact += line;
      return round(exact) - before;
    }
    const lines = had.map(({ item_id, amount, discount: off, part }) => {
      const mine = add(BigInt(amount) * part);
      const mineOff = 0 - add(BigInt(-off) * part);
      return { item_id, amount: mine, discount: mineOff, cost: mine - mineOff, wasSplit: part !== whole };
    });
    const exactOf = (key: 'amount' | 'cost') => had.reduce((all, item) => all + BigInt(item[key]) * item.part, BigInt(0));
    const discountPart = 0 - add((BigInt(-billDiscount) * exactOf('cost')) / costOr1);
    const tipPart = add((BigInt(tip) * exactOf('amount')) / subtotalOr1);
    return { participant, exact, lines, discountPart, tipPart };
  });

  const pending = round(BigInt(total) * whole - parts.reduce((all, part) => all + part.exact, BigInt(0)));
  // Who takes the difference, in order
  const takers = parts.filter((part) => part.exact > 0).sort((a, b) =>
    Number(b.participant.participant_id === payer_id) - Number(a.participant.participant_id === payer_id)
    || Number(b.exact > a.exact) - Number(b.exact < a.exact)
    || a.participant.name.localeCompare(b.participant.name, 'es'));
  const rounded = takers.map((part) => round(part.exact));
  const settled = settle(rounded, total - pending - sum(rounded));
  const differences = new Map(takers.map((part, i) => [part, settled[i] - rounded[i]]));

  return {
    participants: parts.map((part): ParticipantShare => {
      const { participant, lines } = part;
      let { discountPart, tipPart } = part;
      const difference = differences.get(part) ?? 0;
      if (tipPart > 0 && tipPart + difference >= 0) {
        tipPart += difference;
      } else if (discountPart > 0 && discountPart - difference >= 0) {
        discountPart -= difference;
      } else if (difference !== 0) {
        const order = lines.toSorted((a, b) => Number(b.wasSplit) - Number(a.wasSplit) || b.cost - a.cost);
        const costs = settle([...order.map((line) => line.cost), tipPart], difference);
        order.forEach((line, i) => {
          line.amount += costs[i] - line.cost;
          line.cost = costs[i];
        });
        tipPart = costs[order.length];
      }
      const itemParts = lines.map(({ wasSplit: _, ...line }) => line);
      const had = sum(itemParts.map((line) => line.amount));
      const off = sum(itemParts.map((line) => line.discount));
      return {
        participant,
        items: itemParts,
        subtotal: had,
        itemDiscounts: off,
        billDiscount: discountPart,
        tip: tipPart,
        share: had - off - discountPart + tipPart,
      };
    }),
    items: amounts,
    subtotal,
    itemDiscounts,
    billDiscount,
    tip,
    total,
    unassigned: { count: items.filter((item) => givenOf(item) < item.quantity).length, amount: pending },
  };
}
