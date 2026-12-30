import type { BillShares, BillToSplit, ParticipantShare, ViewItem, ViewParticipant } from "@/types/index";

/** Pesos in a dictionary's `locale`: "$23.656" in Spanish, "CLP 23,656" in English, where "$" would read as dollars. */
export function formatCurrency(amount: number, locale: string): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency: "CLP", maximumFractionDigits: 0 }).format(amount);
}

/** How many units of an item somebody who had it had: one unless stated. */
export function unitsOf(item: Pick<ViewItem, "units">, participantId: string): number {
  return item.units?.[participantId] ?? 1;
}

/**
 * Computes every amount of a bill: each participant's part of each item and of the tip, their share, and the totals.
 *
 * In this order:
 * 1. Units: an item's cost (price × quantity) is split among its assignees in proportion to their units, rounded down;
 *    the remainder goes to the one whose name sorts first. Units need not add up to the quantity.
 * 2. Tip: split in proportion to what each participant had, rounded down; the last participant absorbs the rest,
 *    which includes the tip of unassigned items.
 *
 * With at least one participant, the shares add up to the bill's total less the cost of its unassigned items.
 */
export function calculateShares({ items, participants, tip_percentage }: BillToSplit): BillShares {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tip = Math.round((tip_percentage / 100) * subtotal);

  const itemParts = new Map<string, ParticipantShare["items"]>(participants.map((p) => [p.participant_id, []]));
  for (const item of items) {
    const assignees = item.assignee_ids
      .map((id) => participants.find((p) => p.participant_id === id))
      .filter((p): p is ViewParticipant => p !== undefined)
      .sort((a, b) => a.name.localeCompare(b.name));

    const cost = item.price * item.quantity;
    const units = assignees.map((p) => unitsOf(item, p.participant_id));
    const allUnits = units.reduce((sum, n) => sum + n, 0);
    const amounts = units.map((n) => Math.floor((cost * n) / allUnits));
    const remainder = cost - amounts.reduce((sum, amount) => sum + amount, 0);
    assignees.forEach((participant, i) => {
      itemParts.get(participant.participant_id)?.push({ item_id: item.item_id, amount: amounts[i] + (i === 0 ? remainder : 0) });
    });
  }

  let tipLeft = tip;
  const shares = participants.map((participant, i) => {
    const parts = itemParts.get(participant.participant_id) ?? [];
    const had = parts.reduce((sum, part) => sum + part.amount, 0);
    const isLast = i === participants.length - 1;
    const tipPart = isLast || subtotal === 0 ? tipLeft : Math.floor((had / subtotal) * tip);
    tipLeft -= tipPart;
    return { participant, items: parts, subtotal: had, tip: tipPart, share: had + tipPart };
  });

  return {
    participants: shares,
    subtotal,
    tip,
    total: subtotal + tip,
    hasUnassignedItems: items.some((item) => item.assignee_ids.length === 0),
  };
}
