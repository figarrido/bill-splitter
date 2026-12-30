import type { BillShares, BillToSplit, ParticipantShare, ViewParticipant } from "@/types/index";

// --- Currency config (edit these two lines to change locale/currency) ---
const LOCALE = "es-CL";
const CURRENCY = "CLP";

const formatter = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: CURRENCY,
  maximumFractionDigits: 0,
});

export function formatCurrency(amount: number): string {
  return formatter.format(amount);
}

/**
 * Computes every amount of a bill: each participant's part of each item and of the tip, their share, and the totals.
 *
 * An item's cost (price × quantity) is split evenly among its assignees; the remainder goes to the one whose
 * name sorts first. The tip is split in proportion to what each participant had, rounded down; the last participant
 * absorbs the rest, which includes the tip of unassigned items.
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
    const base = Math.floor(cost / assignees.length);
    const remainder = cost % assignees.length;
    assignees.forEach((participant, i) => {
      itemParts.get(participant.participant_id)?.push({ item_id: item.item_id, amount: base + (i === 0 ? remainder : 0) });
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
