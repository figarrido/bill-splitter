import type { ItemWithAssignees, Person, PersonTotal } from "@/types/index";

// --- Currency config (edit these two lines to change locale/currency) ---
const LOCALE = "es-CL";
const CURRENCY = "CLP";

const formatter = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: CURRENCY,
  maximumFractionDigits: 0,
});

export function formatCurrency(cents: number): string {
  return formatter.format(cents);
}

/**
 * Calculates each person's share of the bill subtotal.
 *
 * Each item's total (price_cents × quantity) is split evenly among its assignees.
 * The integer remainder goes to the assignee whose NAME sorts first alphabetically
 * (not by UUID — UUIDs sort differently from names).
 * People not assigned any items get total_cents = 0.
 * Unassigned items (assignee_ids.length === 0) are skipped.
 */
export function calculatePersonSubtotals(
  items: ItemWithAssignees[],
  people: Person[],
): PersonTotal[] {
  const totals = new Map<string, number>(people.map((p) => [p.person_id, 0]));

  for (const item of items) {
    if (item.assignee_ids.length === 0) {continue;}

    // Resolve Person objects for assignees, then sort by name (not UUID)
    const assigneePeople = item.assignee_ids
      .map((id) => people.find((p) => p.person_id === id))
      .filter((p): p is Person => p !== undefined)
      .sort((a, b) => a.name.localeCompare(b.name));

    if (assigneePeople.length === 0) {continue;}

    const total = item.price_cents * item.quantity;
    const n = assigneePeople.length;
    const base = Math.floor(total / n);
    const remainder = total % n;

    assigneePeople.forEach((person, i) => {
      // First person alphabetically gets the remainder (index 0 after name sort)
      const share = base + (i === 0 ? remainder : 0);
      totals.set(person.person_id, (totals.get(person.person_id) ?? 0) + share);
    });
  }

  return people.map((person) => ({
    person,
    total_cents: totals.get(person.person_id) ?? 0,
  }));
}

/**
 * Distributes tipAmount proportionally based on each person's subtotal.
 *
 * Each person's share = floor((personSubtotal / billSubtotal) × tipAmount).
 * The LAST person in the array absorbs the accumulated rounding error so that
 * the sum of all shares equals tipAmount exactly.
 *
 * Returns a new PersonTotal[] where total_cents = each person's tip share only
 * (not subtotal + tip).
 * When billSubtotal === 0: returns all zeros to prevent division by zero.
 */
export function calculateTipShares(
  personSubtotals: PersonTotal[],
  billSubtotal: number,
  tipAmount: number,
): PersonTotal[] {
  if (billSubtotal === 0 || tipAmount === 0) {
    return personSubtotals.map((pt) => ({ person: pt.person, total_cents: 0 }));
  }

  let distributed = 0;
  return personSubtotals.map((pt, i) => {
    let share: number;
    if (i === personSubtotals.length - 1) {
      // Last person absorbs accumulated rounding error — sum is guaranteed exact
      share = tipAmount - distributed;
    } else {
      share = Math.floor((pt.total_cents / billSubtotal) * tipAmount);
      distributed += share;
    }
    return { person: pt.person, total_cents: share };
  });
}
