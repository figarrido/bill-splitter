import { describe, it, expect } from "vitest";

import { calculateShares, formatCurrency } from "@/utils/calculations";

import type { BillDiscount, BillShares, ItemWithAssignees, Participant } from "@/types";

// ---------------------------------------------------------------------------
// Test helpers
// ---------------------------------------------------------------------------

function makeParticipant(name: string, participant_id: string): Participant {
  return {
    participant_id,
    name,
    bill_id: "bill-1",
    created_at: "2026-01-01T00:00:00Z",
  };
}

function makeItem(
  price: number,
  assignee_ids: string[],
  quantity = 1,
): ItemWithAssignees {
  return {
    item_id: `item-${Math.random().toString(36).slice(2)}`,
    bill_id: "bill-1",
    name: "Test Item",
    price,
    quantity,
    created_at: "2026-01-01T00:00:00Z",
    discount_percentage: null,
    discount_amount: null,
    assignee_ids,
  };
}

// Participants with UUIDs in NON-alphabetical order by UUID, but names sorted alphabetically:
// Alice < Bob < Charlie
const alice = makeParticipant("Alice", "zzz-alice-uuid");
const bob = makeParticipant("Bob", "aaa-bob-uuid");
const charlie = makeParticipant("Charlie", "mmm-charlie-uuid");

function sharesOf(items: ItemWithAssignees[], participants: Participant[], tip_percentage = 0, discount: BillDiscount = {}): BillShares {
  return calculateShares({ items, participants, tip_percentage, ...discount });
}

/** One amount per participant, by name. */
function byName(bill: BillShares, amount: "subtotal" | "itemDiscounts" | "billDiscount" | "tip" | "share"): Record<string, number> {
  return Object.fromEntries(bill.participants.map((p) => [p.participant.name, p[amount]]));
}

function sum(amounts: number[]): number {
  return amounts.reduce((total, amount) => total + amount, 0);
}

// ---------------------------------------------------------------------------
// formatCurrency
// ---------------------------------------------------------------------------

describe("formatCurrency", () => {
  it("formats 1500 as $1.500 (CLP locale)", () => {
    expect(formatCurrency(1500, "es-CL")).toBe("$1.500");
  });

  it("formats 0 as $0", () => {
    expect(formatCurrency(0, "es-CL")).toBe("$0");
  });

  it("formats 999 as $999", () => {
    expect(formatCurrency(999, "es-CL")).toBe("$999");
  });

  it("formats 10000 as $10.000", () => {
    expect(formatCurrency(10000, "es-CL")).toBe("$10.000");
  });

  it("names the currency in English, where $ would read as dollars", () => {
    expect(formatCurrency(23656, "en-US")).toBe("CLP\u00a023,656");
  });
});

// ---------------------------------------------------------------------------
// calculateShares
// ---------------------------------------------------------------------------

describe("calculateShares: items", () => {
  it("returns zeros when there are no items", () => {
    expect(sharesOf([], [alice], 10)).toEqual({
      participants: [{ participant: alice, items: [], subtotal: 0, itemDiscounts: 0, billDiscount: 0, tip: 0, share: 0 }],
      items: [],
      subtotal: 0,
      itemDiscounts: 0,
      billDiscount: 0,
      tip: 0,
      total: 0,
      hasUnassignedItems: false,
    });
  });

  it("assigns entire item cost to sole assignee", () => {
    const bill = sharesOf([makeItem(10, [alice.participant_id])], [alice, bob]);
    expect(byName(bill, "share")).toEqual({ Alice: 10, Bob: 0 });
  });

  it("splits evenly between two assignees (no remainder)", () => {
    const bill = sharesOf([makeItem(10, [alice.participant_id, bob.participant_id])], [alice, bob]);
    expect(byName(bill, "share")).toEqual({ Alice: 5, Bob: 5 });
  });

  it("gives remainder to alphabetically-first participant (Alice < Bob < Charlie)", () => {
    // 10 / 3 = 3 remainder 1; ids and both orders are not alphabetical, to confirm sorting is by name
    const item = makeItem(10, [charlie.participant_id, alice.participant_id, bob.participant_id]);
    const bill = sharesOf([item], [charlie, bob, alice]);
    expect(byName(bill, "share")).toEqual({ Alice: 4, Bob: 3, Charlie: 3 });
  });

  it("gives the whole remainder to that one participant", () => {
    // 11 / 3 = 3 remainder 2
    const item = makeItem(11, [alice.participant_id, bob.participant_id, charlie.participant_id]);
    expect(byName(sharesOf([item], [alice, bob, charlie]), "share")).toEqual({ Alice: 5, Bob: 3, Charlie: 3 });
  });

  it("applies quantity multiplier (price × quantity)", () => {
    const bill = sharesOf([makeItem(10, [alice.participant_id, bob.participant_id], 3)], [alice, bob]);
    expect(byName(bill, "share")).toEqual({ Alice: 15, Bob: 15 });
    expect(bill.subtotal).toBe(30);
  });

  it("handles 7-peso item split 3 ways: alice=3 (remainder), bob=2, charlie=2", () => {
    const item = makeItem(7, [alice.participant_id, bob.participant_id, charlie.participant_id]);
    expect(byName(sharesOf([item], [alice, bob, charlie]), "share")).toEqual({ Alice: 3, Bob: 2, Charlie: 2 });
  });

  it("gives each participant their part of each item they had, and adds the parts up", () => {
    const shared = makeItem(7, [alice.participant_id, bob.participant_id]);
    const own = makeItem(20, [bob.participant_id]);
    const free = makeItem(0, [alice.participant_id]);
    const bill = sharesOf([shared, own, free], [alice, bob]);
    expect(bill.participants.map((p) => p.items)).toEqual([
      [{ item_id: shared.item_id, amount: 4, discount: 0, cost: 4 }, { item_id: free.item_id, amount: 0, discount: 0, cost: 0 }],
      [{ item_id: shared.item_id, amount: 3, discount: 0, cost: 3 }, { item_id: own.item_id, amount: 20, discount: 0, cost: 20 }],
    ]);
    expect(byName(bill, "subtotal")).toEqual({ Alice: 4, Bob: 23 });
  });
});

describe("calculateShares: units", () => {
  const fries = (units: Record<string, number>, price = 9000, quantity = 1) =>
    ({ ...makeItem(price, [alice.participant_id, bob.participant_id], quantity), units });

  it("splits an item in proportion to units: 2 to 1", () => {
    const bill = sharesOf([fries({ [alice.participant_id]: 2 })], [alice, bob]);
    expect(byName(bill, "share")).toEqual({ Alice: 6000, Bob: 3000 });
  });

  it("splits evenly with no units, or with the same for everyone", () => {
    expect(byName(sharesOf([fries({})], [alice, bob]), "share")).toEqual({ Alice: 4500, Bob: 4500 });
    const three = { [alice.participant_id]: 3, [bob.participant_id]: 3 };
    expect(byName(sharesOf([fries(three)], [alice, bob]), "share")).toEqual({ Alice: 4500, Bob: 4500 });
  });

  it("splits the whole cost when the units don't add up to the quantity", () => {
    // 5 × $1.000 between 3 units and 1
    const bill = sharesOf([fries({ [alice.participant_id]: 3 }, 1000, 5)], [alice, bob]);
    expect(byName(bill, "share")).toEqual({ Alice: 3750, Bob: 1250 });
  });

  it("gives what doesn't divide to whoever sorts first", () => {
    // 100 / 3: Bob's two units are 66,67
    const bill = sharesOf([fries({ [bob.participant_id]: 2 }, 100)], [alice, bob]);
    expect(byName(bill, "share")).toEqual({ Alice: 34, Bob: 66 });
  });

  it("ignores the units of somebody who didn't have it", () => {
    const item = { ...makeItem(100, [alice.participant_id]), units: { [bob.participant_id]: 4 } };
    expect(byName(sharesOf([item], [alice, bob]), "share")).toEqual({ Alice: 100, Bob: 0 });
  });
});

describe("calculateShares: item discounts", () => {
  const both = [alice.participant_id, bob.participant_id];

  it("takes a percentage off the item's whole cost", () => {
    // 2 × $3.500 less 20%: 7.000 - 1.400
    const bill = sharesOf([{ ...makeItem(3500, both, 2), discount_percentage: 20 }], [alice, bob]);
    expect(byName(bill, "share")).toEqual({ Alice: 2800, Bob: 2800 });
    expect(bill).toMatchObject({ subtotal: 7000, itemDiscounts: 1400, total: 5600 });
  });

  it("rounds a percentage to the nearest peso, half up and exactly", () => {
    const off = (price: number, discount_percentage: number) =>
      sharesOf([{ ...makeItem(price, both), discount_percentage }], [alice, bob]).itemDiscounts;
    // 14,5: in floating point 0.29 × 50 falls short of it
    expect(off(50, 29)).toBe(15);
    expect(off(990, 15)).toBe(149);
    expect(off(3, 10)).toBe(0);
    expect(off(990, 100)).toBe(990);
  });

  it("takes a fixed amount off once, not per unit of quantity", () => {
    const bill = sharesOf([{ ...makeItem(3500, both, 2), discount_amount: 1000 }], [alice, bob]);
    expect(byName(bill, "share")).toEqual({ Alice: 3000, Bob: 3000 });
  });

  it("never takes an item below zero", () => {
    const bill = sharesOf([{ ...makeItem(3500, [alice.participant_id]), discount_amount: 5000 }, makeItem(1000, [bob.participant_id])], [alice, bob]);
    expect(byName(bill, "share")).toEqual({ Alice: 0, Bob: 1000 });
    expect(bill).toMatchObject({ itemDiscounts: 3500, total: 1000 });
  });

  it("shares the discount by units, as the cost", () => {
    const item = { ...makeItem(9000, both), units: { [alice.participant_id]: 2 }, discount_amount: 3000 };
    const bill = sharesOf([item], [alice, bob]);
    expect(bill.participants[0].items).toEqual([{ item_id: item.item_id, amount: 6000, discount: 2000, cost: 4000 }]);
    expect(byName(bill, "itemDiscounts")).toEqual({ Alice: 2000, Bob: 1000 });
  });

  it("leaves the tip on what the items cost before it", () => {
    const items = [{ ...makeItem(10000, [alice.participant_id]), discount_percentage: 50 }, makeItem(10000, [bob.participant_id])];
    const bill = sharesOf(items, [alice, bob], 10);
    expect(byName(bill, "tip")).toEqual({ Alice: 1000, Bob: 1000 });
    expect(byName(bill, "share")).toEqual({ Alice: 6000, Bob: 11000 });
  });
});

describe("calculateShares: bill discount", () => {
  const mine = [makeItem(30000, [alice.participant_id]), makeItem(10000, [bob.participant_id])];

  it("takes a fixed amount off, in proportion to what each had", () => {
    const bill = sharesOf(mine, [alice, bob], 0, { discount_amount: 6000 });
    expect(byName(bill, "billDiscount")).toEqual({ Alice: 4500, Bob: 1500 });
    expect(byName(bill, "share")).toEqual({ Alice: 25500, Bob: 8500 });
    expect(bill).toMatchObject({ subtotal: 40000, billDiscount: 6000, total: 34000 });
  });

  it("takes a percentage off", () => {
    expect(sharesOf(mine, [alice, bob], 0, { discount_percentage: 15 })).toMatchObject({ billDiscount: 6000, total: 34000 });
    // 14,5
    expect(sharesOf([makeItem(50, [alice.participant_id])], [alice], 0, { discount_percentage: 29 }).billDiscount).toBe(15);
  });

  it("stops a percentage at its cap", () => {
    expect(sharesOf(mine, [alice, bob], 0, { discount_percentage: 30, discount_cap: 10000 }).billDiscount).toBe(10000);
    expect(sharesOf(mine, [alice, bob], 0, { discount_percentage: 20, discount_cap: 10000 }).billDiscount).toBe(8000);
  });

  it("never takes off more than the items cost: only the tip is left", () => {
    const bill = sharesOf(mine, [alice, bob], 10, { discount_amount: 99999 });
    expect(bill).toMatchObject({ billDiscount: 40000, tip: 4000, total: 4000 });
    expect(byName(bill, "share")).toEqual({ Alice: 3000, Bob: 1000 });
  });

  it("is a percentage of the items after their own discounts, and spread by them", () => {
    const items = [{ ...makeItem(30000, [alice.participant_id]), discount_percentage: 50 }, makeItem(5000, [bob.participant_id])];
    // 10% of 15.000 + 5.000
    const bill = sharesOf(items, [alice, bob], 0, { discount_percentage: 10 });
    expect(byName(bill, "billDiscount")).toEqual({ Alice: 1500, Bob: 500 });
  });

  it("leaves the tip on the subtotal before any discount", () => {
    const items = [{ ...makeItem(30000, [alice.participant_id]), discount_amount: 5000 }, makeItem(10000, [bob.participant_id])];
    const bill = sharesOf(items, [alice, bob], 10, { discount_percentage: 50 });
    expect(bill).toMatchObject({ subtotal: 40000, tip: 4000, total: 21500 });
    expect(byName(bill, "tip")).toEqual({ Alice: 3000, Bob: 1000 });
  });

  it("keeps with an unassigned item its part of the discount", () => {
    const bill = sharesOf([...mine, makeItem(10000, [])], [alice, bob, charlie], 0, { discount_amount: 5000 });
    expect(byName(bill, "share")).toEqual({ Alice: 27000, Bob: 9000, Charlie: 0 });
  });

  it("adds up to the bill total with awkward numbers, and leaves nobody below zero", () => {
    const people = [charlie, alice, bob];
    for (let n = 1; n < 400; n++) {
      const items = [[0], [1, 2], [0, 1, 2]].map((who, i) => ({ ...makeItem(n * 13 + i, who.map((j) => people[j].participant_id)), discount_percentage: (n * i) % 101 }));
      const bill = sharesOf(items, people, n % 21, { discount_amount: n * 17 });
      expect(sum(bill.participants.map((p) => p.share))).toBe(bill.total);
      expect(Math.min(...bill.participants.map((p) => p.share))).toBeGreaterThanOrEqual(0);
    }
  });
});

describe("calculateShares: tip", () => {
  it("distributes tip proportionally: alice:100, bob:200, charlie:50, tip=35", () => {
    const items = [makeItem(100, [alice.participant_id]), makeItem(200, [bob.participant_id]), makeItem(50, [charlie.participant_id])];
    const bill = sharesOf(items, [alice, bob, charlie], 10);
    expect(byName(bill, "tip")).toEqual({ Alice: 10, Bob: 20, Charlie: 5 });
    expect(byName(bill, "share")).toEqual({ Alice: 110, Bob: 220, Charlie: 55 });
    expect(bill).toMatchObject({ subtotal: 350, tip: 35, total: 385 });
  });

  it("last participant absorbs rounding: alice:15, bob:15, tip=3 (sum=3 exact)", () => {
    const items = [makeItem(15, [alice.participant_id]), makeItem(15, [bob.participant_id])];
    expect(byName(sharesOf(items, [alice, bob], 10), "tip")).toEqual({ Alice: 1, Bob: 2 });
    // last in the bill's order, not by name
    expect(byName(sharesOf(items, [bob, alice], 10), "tip")).toEqual({ Alice: 2, Bob: 1 });
  });

  it("returns all zeros when the subtotal is 0 (no division by zero)", () => {
    const bill = sharesOf([makeItem(0, [alice.participant_id])], [alice, bob], 100);
    expect(byName(bill, "tip")).toEqual({ Alice: 0, Bob: 0 });
    expect(bill.total).toBe(0);
  });

  it("returns all zeros when the tip is 0%", () => {
    const bill = sharesOf([makeItem(100, [alice.participant_id]), makeItem(200, [bob.participant_id])], [alice, bob], 0);
    expect(byName(bill, "tip")).toEqual({ Alice: 0, Bob: 0 });
  });

  it("tip parts add up to the tip with awkward numbers", () => {
    const items = [makeItem(33, [alice.participant_id]), makeItem(33, [bob.participant_id]), makeItem(34, [charlie.participant_id])];
    const bill = sharesOf(items, [alice, bob, charlie], 17);
    expect(bill.tip).toBe(17);
    expect(sum(bill.participants.map((p) => p.tip))).toBe(17);
  });
});

describe("calculateShares: unassigned items", () => {
  it("count in the bill total but in no participant's items, and are flagged", () => {
    const bill = sharesOf([makeItem(100, []), makeItem(50, [alice.participant_id])], [alice, bob]);
    expect(byName(bill, "subtotal")).toEqual({ Alice: 50, Bob: 0 });
    expect(bill).toMatchObject({ subtotal: 150, total: 150, hasUnassignedItems: true });
  });

  it("their tip goes to the last participant, like the rest of the tip's rounding", () => {
    const bill = sharesOf([makeItem(100, []), makeItem(100, [alice.participant_id])], [alice, bob], 10);
    expect(byName(bill, "tip")).toEqual({ Alice: 10, Bob: 10 });
  });

  it("with no participants, the bill still has its totals", () => {
    const item = makeItem(100, []);
    expect(sharesOf([item], [], 10)).toEqual({
      participants: [],
      items: [{ item_id: item.item_id, amount: 100, discount: 0, cost: 100 }],
      subtotal: 100,
      itemDiscounts: 0,
      billDiscount: 0,
      tip: 10,
      total: 110,
      hasUnassignedItems: true,
    });
  });
});

describe("calculateShares: what the shares add up to", () => {
  const everyone = [charlie, alice, bob];
  const ids = everyone.map((p) => p.participant_id);
  const someone = [[ids[0]], [ids[1], ids[2]], ids];
  const tips = Array.from({ length: 101 }, (_, tip) => tip);

  it("the bill total, when every item is assigned", () => {
    for (const tip of tips) {
      for (let price = 0; price < 60; price++) {
        const items = someone.map((assignees, i) => makeItem(price * 7 + i, assignees, i + 1));
        const bill = sharesOf(items, everyone, tip);
        expect(sum(bill.participants.map((p) => p.share))).toBe(bill.total);
      }
    }
  });

  it("the bill total less the price of the unassigned items, when there are any", () => {
    for (const tip of tips) {
      for (let price = 0; price < 60; price++) {
        const items = [...someone, []].map((assignees, i) => makeItem(price * 7 + i, assignees, i + 1));
        const unassigned = items[3].price * items[3].quantity;
        const bill = sharesOf(items, everyone, tip);
        expect(sum(bill.participants.map((p) => p.share))).toBe(bill.total - unassigned);
      }
    }
  });
});
