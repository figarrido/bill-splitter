import type { ItemWithAssignees, Participant, ParticipantTotal } from "@/types/index";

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
 * Calculates each participant's share of the bill subtotal.
 *
 * Each item's total (price × quantity) is split evenly among its assignees.
 * The integer remainder goes to the assignee whose NAME sorts first alphabetically
 * (not by UUID — UUIDs sort differently from names).
 * Participants not assigned any items get total = 0.
 * Unassigned items (assignee_ids.length === 0) are skipped.
 */
export function calculateParticipantSubtotals(
  items: ItemWithAssignees[],
  participants: Participant[],
): ParticipantTotal[] {
  const totals = new Map<string, number>(participants.map((p) => [p.participant_id, 0]));

  for (const item of items) {
    if (item.assignee_ids.length === 0) {continue;}

    // Resolve Participant objects for assignees, then sort by name (not UUID)
    const assignees = item.assignee_ids
      .map((id) => participants.find((p) => p.participant_id === id))
      .filter((p): p is Participant => p !== undefined)
      .sort((a, b) => a.name.localeCompare(b.name));

    if (assignees.length === 0) {continue;}

    const total = item.price * item.quantity;
    const n = assignees.length;
    const base = Math.floor(total / n);
    const remainder = total % n;

    assignees.forEach((participant, i) => {
      // First participant alphabetically gets the remainder (index 0 after name sort)
      const share = base + (i === 0 ? remainder : 0);
      totals.set(participant.participant_id, (totals.get(participant.participant_id) ?? 0) + share);
    });
  }

  return participants.map((participant) => ({
    participant,
    total: totals.get(participant.participant_id) ?? 0,
  }));
}

/**
 * Distributes tipAmount proportionally based on each participant's subtotal.
 *
 * Each participant's share = floor((participantSubtotal / billSubtotal) × tipAmount).
 * The LAST participant in the array absorbs the accumulated rounding error so that
 * the sum of all shares equals tipAmount exactly.
 *
 * Returns a new ParticipantTotal[] where total = each participant's tip share only
 * (not subtotal + tip).
 * When billSubtotal === 0: returns all zeros to prevent division by zero.
 */
export function calculateTipShares(
  participantSubtotals: ParticipantTotal[],
  billSubtotal: number,
  tipAmount: number,
): ParticipantTotal[] {
  if (billSubtotal === 0 || tipAmount === 0) {
    return participantSubtotals.map((pt) => ({ participant: pt.participant, total: 0 }));
  }

  let distributed = 0;
  return participantSubtotals.map((pt, i) => {
    let share: number;
    if (i === participantSubtotals.length - 1) {
      // Last participant absorbs accumulated rounding error — sum is guaranteed exact
      share = tipAmount - distributed;
    } else {
      share = Math.floor((pt.total / billSubtotal) * tipAmount);
      distributed += share;
    }
    return { participant: pt.participant, total: share };
  });
}
