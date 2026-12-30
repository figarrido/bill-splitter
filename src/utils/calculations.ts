import type { BillShares, BillToSplit, Discount, ItemAmounts, ParticipantShare, ViewItem, ViewParticipant } from "@/types/index";

/** Pesos in a dictionary's `locale`: "$23.656" in Spanish, "CLP 23,656" in English, where "$" would read as dollars. */
export function formatCurrency(amount: number, locale: string): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency: "CLP", maximumFractionDigits: 0 }).format(amount);
}

/** How many units of an item somebody who had it had: one unless stated. */
export function unitsOf(item: Pick<ViewItem, "units">, participantId: string): number {
  return item.units?.[participantId] ?? 1;
}

/** A percentage of an amount, to the nearest peso, half up. Whole numbers until the end: 0.29 × 50 falls short of 14.5. */
function percentOf(amount: number, percentage: number): number {
  return Math.floor((amount * percentage + 50) / 100);
}

/** What a discount takes off an amount: never more than all of it. */
function discountOn(amount: number, { discount_percentage, discount_amount }: Discount): number {
  return Math.min(amount, discount_amount ?? percentOf(amount, discount_percentage ?? 0));
}

const sum = (amounts: number[]) => amounts.reduce((total, amount) => total + amount, 0);

/** Splits an amount in proportion to units, rounded down; what is left goes to the first one. */
function split(amount: number, units: number[]): number[] {
  const parts = units.map((n) => Math.floor((amount * n) / sum(units)));
  return parts.map((part, i) => (i === 0 ? part + amount - sum(parts) : part));
}

/**
 * Computes every amount of a bill: each participant's part of each item and of the tip, their share, and the totals.
 *
 * In this order:
 * 1. Units: an item's amount (price × quantity) is split among its assignees in proportion to their units, rounded down;
 *    the remainder goes to the one whose name sorts first. Units need not add up to the quantity.
 * 2. Item discount: off the item's whole amount, never more than it. What is left, its cost, is split in the same way.
 * 3. Tip: on the subtotal, which is before discounts. Split in proportion to each participant's items before discounts,
 *    rounded down; the last participant absorbs the rest, which includes the tip of unassigned items.
 *
 * With at least one participant, the shares add up to the bill's total less the cost of its unassigned items.
 */
export function calculateShares({ items, participants, tip_percentage }: BillToSplit): BillShares {
  const amounts = items.map((item): ItemAmounts => {
    const amount = item.price * item.quantity;
    const discount = discountOn(amount, item);
    return { item_id: item.item_id, amount, discount, cost: amount - discount };
  });
  const subtotal = sum(amounts.map((item) => item.amount));
  const itemDiscounts = sum(amounts.map((item) => item.discount));
  const tip = Math.round((tip_percentage / 100) * subtotal);

  const itemParts = new Map<string, ItemAmounts[]>(participants.map((p) => [p.participant_id, []]));
  items.forEach((item, i) => {
    const assignees = item.assignee_ids
      .map((id) => participants.find((p) => p.participant_id === id))
      .filter((p): p is ViewParticipant => p !== undefined)
      .sort((a, b) => a.name.localeCompare(b.name));
    const units = assignees.map((p) => unitsOf(item, p.participant_id));
    const amountParts = split(amounts[i].amount, units);
    const costParts = split(amounts[i].cost, units);
    assignees.forEach((participant, j) => {
      const [amount, cost] = [amountParts[j], costParts[j]];
      itemParts.get(participant.participant_id)?.push({ item_id: item.item_id, amount, discount: amount - cost, cost });
    });
  });

  let tipLeft = tip;
  const shares = participants.map((participant, i): ParticipantShare => {
    const parts = itemParts.get(participant.participant_id) ?? [];
    const had = sum(parts.map((part) => part.amount));
    const isLast = i === participants.length - 1;
    const tipPart = isLast || subtotal === 0 ? tipLeft : Math.floor((had / subtotal) * tip);
    tipLeft -= tipPart;
    return {
      participant,
      items: parts,
      subtotal: had,
      itemDiscounts: sum(parts.map((part) => part.discount)),
      tip: tipPart,
      share: sum(parts.map((part) => part.cost)) + tipPart,
    };
  });

  return {
    participants: shares,
    items: amounts,
    subtotal,
    itemDiscounts,
    tip,
    total: subtotal - itemDiscounts + tip,
    hasUnassignedItems: items.some((item) => item.assignee_ids.length === 0),
  };
}
