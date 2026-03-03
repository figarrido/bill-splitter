import { describe, it, expect } from "vitest";
import {
  calculatePersonSubtotals,
  calculateTipShares,
  formatCurrency,
} from "@/utils/calculations";
import type { Person, ItemWithAssignees, PersonTotal } from "@/types";

// ---------------------------------------------------------------------------
// Test helpers
// ---------------------------------------------------------------------------

function makePerson(name: string, person_id: string): Person {
  return {
    person_id,
    name,
    bill_id: "bill-1",
    created_at: "2026-01-01T00:00:00Z",
  } as Person;
}

function makeItem(
  price_cents: number,
  assignee_ids: string[],
  quantity = 1,
): ItemWithAssignees {
  return {
    item_id: "item-" + Math.random().toString(36).slice(2),
    bill_id: "bill-1",
    name: "Test Item",
    price_cents,
    quantity,
    created_at: "2026-01-01T00:00:00Z",
    assignee_ids,
  } as ItemWithAssignees;
}

// People with UUIDs in NON-alphabetical order by UUID, but names sorted alphabetically:
// Alice < Bob < Charlie
const alice = makePerson("Alice", "zzz-alice-uuid");
const bob = makePerson("Bob", "aaa-bob-uuid");
const charlie = makePerson("Charlie", "mmm-charlie-uuid");

// ---------------------------------------------------------------------------
// formatCurrency
// ---------------------------------------------------------------------------

describe("formatCurrency", () => {
  it("formats 1500 as $1.500 (CLP locale)", () => {
    expect(formatCurrency(1500)).toBe("$1.500");
  });

  it("formats 0 as $0", () => {
    expect(formatCurrency(0)).toBe("$0");
  });

  it("formats 999 as $999", () => {
    expect(formatCurrency(999)).toBe("$999");
  });

  it("formats 10000 as $10.000", () => {
    expect(formatCurrency(10000)).toBe("$10.000");
  });
});

// ---------------------------------------------------------------------------
// calculatePersonSubtotals
// ---------------------------------------------------------------------------

describe("calculatePersonSubtotals", () => {
  it("returns zero totals when no items", () => {
    const result = calculatePersonSubtotals([], [alice]);
    expect(result).toHaveLength(1);
    expect(result[0].total_cents).toBe(0);
    expect(result[0].person).toEqual(alice);
  });

  it("assigns entire item cost to sole assignee", () => {
    const item = makeItem(10, [alice.person_id]);
    const result = calculatePersonSubtotals([item], [alice, bob]);
    const aliceTotal = result.find((r) => r.person.person_id === alice.person_id)!;
    const bobTotal = result.find((r) => r.person.person_id === bob.person_id)!;
    expect(aliceTotal.total_cents).toBe(10);
    expect(bobTotal.total_cents).toBe(0);
  });

  it("splits evenly between two assignees (no remainder)", () => {
    const item = makeItem(10, [alice.person_id, bob.person_id]);
    const result = calculatePersonSubtotals([item], [alice, bob]);
    const aliceTotal = result.find((r) => r.person.person_id === alice.person_id)!;
    const bobTotal = result.find((r) => r.person.person_id === bob.person_id)!;
    expect(aliceTotal.total_cents).toBe(5);
    expect(bobTotal.total_cents).toBe(5);
  });

  it("gives remainder to alphabetically-first person (Alice < Bob < Charlie)", () => {
    // 10 / 3 = 3 remainder 1 → Alice gets 4, Bob and Charlie get 3
    // UUIDs are in NON-alphabetical order (zzz, aaa, mmm) to confirm sorting is by name
    const item = makeItem(10, [charlie.person_id, alice.person_id, bob.person_id]);
    const result = calculatePersonSubtotals([item], [alice, bob, charlie]);
    const aliceTotal = result.find((r) => r.person.person_id === alice.person_id)!;
    const bobTotal = result.find((r) => r.person.person_id === bob.person_id)!;
    const charlieTotal = result.find((r) => r.person.person_id === charlie.person_id)!;
    expect(aliceTotal.total_cents).toBe(4);
    expect(bobTotal.total_cents).toBe(3);
    expect(charlieTotal.total_cents).toBe(3);
  });

  it("applies quantity multiplier (price × quantity)", () => {
    // price=10, qty=3 → total=30 → alice:15, bob:15
    const item = makeItem(10, [alice.person_id, bob.person_id], 3);
    const result = calculatePersonSubtotals([item], [alice, bob]);
    const aliceTotal = result.find((r) => r.person.person_id === alice.person_id)!;
    const bobTotal = result.find((r) => r.person.person_id === bob.person_id)!;
    expect(aliceTotal.total_cents).toBe(15);
    expect(bobTotal.total_cents).toBe(15);
  });

  it("uses quantity=1 when no explicit quantity provided (DB not-null default)", () => {
    const item = makeItem(10, [alice.person_id]); // quantity defaults to 1 (matching DB default)
    const result = calculatePersonSubtotals([item], [alice]);
    expect(result[0].total_cents).toBe(10);
  });

  it("skips unassigned items (assignee_ids = [])", () => {
    const item = makeItem(100, []); // no assignees
    const result = calculatePersonSubtotals([item], [alice, bob]);
    expect(result.every((r) => r.total_cents === 0)).toBe(true);
  });

  it("handles 7-cent item split 3 ways: alice=3 (remainder), bob=2, charlie=2", () => {
    const item = makeItem(7, [alice.person_id, bob.person_id, charlie.person_id]);
    const result = calculatePersonSubtotals([item], [alice, bob, charlie]);
    const aliceTotal = result.find((r) => r.person.person_id === alice.person_id)!;
    const bobTotal = result.find((r) => r.person.person_id === bob.person_id)!;
    const charlieTotal = result.find((r) => r.person.person_id === charlie.person_id)!;
    expect(aliceTotal.total_cents).toBe(3);
    expect(bobTotal.total_cents).toBe(2);
    expect(charlieTotal.total_cents).toBe(2);
  });

  it("accumulates multiple items correctly", () => {
    const item1 = makeItem(10, [alice.person_id]);
    const item2 = makeItem(20, [bob.person_id]);
    const result = calculatePersonSubtotals([item1, item2], [alice, bob]);
    const aliceTotal = result.find((r) => r.person.person_id === alice.person_id)!;
    const bobTotal = result.find((r) => r.person.person_id === bob.person_id)!;
    expect(aliceTotal.total_cents).toBe(10);
    expect(bobTotal.total_cents).toBe(20);
  });
});

// ---------------------------------------------------------------------------
// calculateTipShares
// ---------------------------------------------------------------------------

describe("calculateTipShares", () => {
  it("distributes tip proportionally: alice:100, bob:200, charlie:50, tip=35", () => {
    const subtotals: PersonTotal[] = [
      { person: alice, total_cents: 100 },
      { person: bob, total_cents: 200 },
      { person: charlie, total_cents: 50 },
    ];
    const result = calculateTipShares(subtotals, 350, 35);
    const aliceTip = result.find((r) => r.person.person_id === alice.person_id)!;
    const bobTip = result.find((r) => r.person.person_id === bob.person_id)!;
    const charlieTip = result.find((r) => r.person.person_id === charlie.person_id)!;
    expect(aliceTip.total_cents).toBe(10);
    expect(bobTip.total_cents).toBe(20);
    expect(charlieTip.total_cents).toBe(5);
    // Sum must be exact
    const sum = result.reduce((acc, r) => acc + r.total_cents, 0);
    expect(sum).toBe(35);
  });

  it("last person absorbs rounding: alice:100, bob:100, tip=3 (sum=3 exact)", () => {
    const subtotals: PersonTotal[] = [
      { person: alice, total_cents: 100 },
      { person: bob, total_cents: 100 },
    ];
    const result = calculateTipShares(subtotals, 200, 3);
    const aliceTip = result.find((r) => r.person.person_id === alice.person_id)!;
    const bobTip = result.find((r) => r.person.person_id === bob.person_id)!;
    expect(aliceTip.total_cents).toBe(1); // floor(0.5 * 3) = 1
    expect(bobTip.total_cents).toBe(2); // remainder: 3 - 1 = 2
    const sum = result.reduce((acc, r) => acc + r.total_cents, 0);
    expect(sum).toBe(3);
  });

  it("returns all zeros when billSubtotal is 0 (no division by zero)", () => {
    const subtotals: PersonTotal[] = [
      { person: alice, total_cents: 0 },
      { person: bob, total_cents: 0 },
    ];
    const result = calculateTipShares(subtotals, 0, 100);
    expect(result.every((r) => r.total_cents === 0)).toBe(true);
  });

  it("returns all zeros when tipAmount is 0", () => {
    const subtotals: PersonTotal[] = [
      { person: alice, total_cents: 100 },
      { person: bob, total_cents: 200 },
    ];
    const result = calculateTipShares(subtotals, 300, 0);
    expect(result.every((r) => r.total_cents === 0)).toBe(true);
  });

  it("sum of tip shares always equals tipAmount exactly", () => {
    // Stress test with awkward numbers
    const subtotals: PersonTotal[] = [
      { person: alice, total_cents: 33 },
      { person: bob, total_cents: 33 },
      { person: charlie, total_cents: 34 },
    ];
    const tip = 17;
    const result = calculateTipShares(subtotals, 100, tip);
    const sum = result.reduce((acc, r) => acc + r.total_cents, 0);
    expect(sum).toBe(tip);
  });
});
