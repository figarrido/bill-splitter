import { describe, it, expect } from "vitest";

import { calculateShares, formatCurrency, partOf } from "@/utils/calculations";

import type { BillDiscount, BillShares, BillToSplit, ItemWithAssignees, ViewParticipant } from "@/types";

// ---------------------------------------------------------------------------
// Test helpers
// ---------------------------------------------------------------------------

function makeParticipant(name: string, participant_id: string): ViewParticipant {
  return {
    participant_id,
    name,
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

function sharesOf(items: ItemWithAssignees[], participants: ViewParticipant[], tip_percentage = 0, rest: BillDiscount & Pick<BillToSplit, "payer_id"> = {}): BillShares {
  return calculateShares({ items, participants, tip_percentage, ...rest });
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
      unassigned: { count: 0, amount: 0 },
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

  it("takes from that one participant what the others' rounding is over", () => {
    // 11 / 3 = 3,67: 4 for the others
    const item = makeItem(11, [alice.participant_id, bob.participant_id, charlie.participant_id]);
    expect(byName(sharesOf([item], [alice, bob, charlie]), "share")).toEqual({ Alice: 3, Bob: 4, Charlie: 4 });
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

  it("gives each participant their part of each item they had, and the odd peso goes to a shared one", () => {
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
  const schop = (units: Record<string, number>, quantity = 3, price = 3500) =>
    ({ ...makeItem(price, [alice.participant_id, bob.participant_id], quantity), split: "units" as const, units });

  it("gives each what their units cost: 3 beers, 2 and 1", () => {
    const bill = sharesOf([schop({ [alice.participant_id]: 2 })], [alice, bob], 10);
    // 7.000 + 700 and 3.500 + 350
    expect(byName(bill, "share")).toEqual({ Alice: 7700, Bob: 3850 });
    expect(bill.unassigned).toEqual({ count: 0, amount: 0 });
  });

  it("leaves pending what nobody had, with its tip and its part of both discounts: 3 beers, 1 and 1", () => {
    const beers = schop({});
    expect(sharesOf([beers], [alice, bob], 10)).toMatchObject({ total: 11550, unassigned: { count: 1, amount: 3850 } });
    // 10.500 - 1.500 = 9.000 - 900 = 8.100 + 1.050 of tip = 9.150: a third each, and a third pending
    const bill = sharesOf([{ ...beers, discount_amount: 1500 }], [alice, bob], 10, { discount_percentage: 10 });
    expect(byName(bill, "share")).toEqual({ Alice: 3050, Bob: 3050 });
    expect(bill).toMatchObject({ total: 9150, unassigned: { count: 1, amount: 3050 } });
  });

  it("is not the same as equally between two", () => {
    expect(byName(sharesOf([{ ...schop({}), split: "equal" }], [alice, bob]), "share")).toEqual({ Alice: 5250, Bob: 5250 });
  });

  it("stays in proportion, with nothing pending, when there are more units than the quantity", () => {
    // 9 of 8, at 1.000
    const bill = sharesOf([schop({ [alice.participant_id]: 5, [bob.participant_id]: 4 }, 8, 1000)], [alice, bob]);
    expect(byName(bill, "share")).toEqual({ Alice: 4444, Bob: 3556 });
    expect(bill.unassigned).toEqual({ count: 0, amount: 0 });
  });

  it("rounds each part to the nearest peso", () => {
    // 100 / 3: Alice's unit is 33,33 and Bob's two are 66,67
    const bill = sharesOf([schop({ [bob.participant_id]: 2 }, 1, 100)], [alice, bob]);
    expect(byName(bill, "share")).toEqual({ Alice: 33, Bob: 67 });
  });

  it("ignores the units of somebody who didn't have it", () => {
    const item = { ...makeItem(100, [alice.participant_id]), split: "units" as const, units: { [bob.participant_id]: 4 } };
    expect(byName(sharesOf([item], [alice, bob]), "share")).toEqual({ Alice: 100, Bob: 0 });
  });
});

describe("calculateShares: portions", () => {
  const [ana, beto, coti, maxi, diego] = ["Ana", "Beto", "Coti", "Maximiliano", "Diego"].map((name) => makeParticipant(name, name));
  const people = [ana, beto, coti, maxi, diego];
  const fries = (portions: Record<string, number[]>, quantity = 2) =>
    ({ ...makeItem(6000, Object.keys(portions), quantity), split: "portions" as const, portions });

  it("splits each plate among its own people: one among 3, the other among 2", () => {
    const bill = sharesOf([fries({ Ana: [1], Beto: [1], Coti: [1], Maximiliano: [2], Diego: [2] })], people, 10);
    expect(byName(bill, "share")).toEqual({ Ana: 2200, Beto: 2200, Coti: 2200, Maximiliano: 3300, Diego: 3300 });
    expect(bill.unassigned).toEqual({ count: 0, amount: 0 });
  });

  it("adds up what somebody had of each plate, in one line, and leaves pending the one with nobody", () => {
    const bill = sharesOf([fries({ Ana: [1, 2], Beto: [2] }, 3)], people);
    expect(byName(bill, "share")).toMatchObject({ Ana: 9000, Beto: 3000, Coti: 0 });
    expect(bill.participants[0].items).toHaveLength(1);
    expect(bill.unassigned).toEqual({ count: 1, amount: 6000 });
  });

  it("stays in proportion when more plates have people than there are now", () => {
    // 6.000 in three parts
    const bill = sharesOf([fries({ Ana: [1], Beto: [2], Coti: [3], Diego: [3] }, 1)], people);
    expect(byName(bill, "share")).toMatchObject({ Ana: 2000, Beto: 2000, Coti: 1000, Diego: 1000 });
    expect(bill.unassigned.amount).toBe(0);
  });
});

describe("partOf", () => {
  it("is within a peso of the line in the share, which is rounded by running total", () => {
    const item = { ...makeItem(3333, [alice.participant_id, bob.participant_id], 7), split: "units" as const, units: { [alice.participant_id]: 4 }, discount_percentage: 15 };
    const { participants, items } = sharesOf([makeItem(100, [alice.participant_id, bob.participant_id, charlie.participant_id]), item], [alice, bob, charlie], 10, { payer_id: charlie.participant_id });
    // 23.331 - 3.500 = 19.831 in 7 parts: 4 for Alice and 1 for Bob
    expect([4, 1].map((units) => partOf(items[1].cost, BigInt(units), BigInt(7)))).toEqual([11332, 2833]);
    expect(Math.abs(participants[0].items[1].cost - 11332)).toBeLessThanOrEqual(1);
    expect(Math.abs(participants[1].items[1].cost - 2833)).toBeLessThanOrEqual(1);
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
    const item = { ...makeItem(3000, both, 3), split: "units" as const, units: { [alice.participant_id]: 2 }, discount_amount: 3000 };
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

  it("is rounded half up and exactly: 29% of 50 is 14,5", () => {
    expect(sharesOf([makeItem(50, [alice.participant_id])], [alice], 29)).toMatchObject({ tip: 15, total: 65 });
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
  it("neither their cost nor their tip is in anyone's share: both are pending", () => {
    const bill = sharesOf([makeItem(10000, []), makeItem(5000, [alice.participant_id])], [alice, bob], 10);
    expect(byName(bill, "share")).toEqual({ Alice: 5500, Bob: 0 });
    expect(bill).toMatchObject({ subtotal: 15000, total: 16500, unassigned: { count: 1, amount: 11000 } });
  });

  it("their part of the bill's discount is pending with them: assigning them changes nobody else's share", () => {
    const wine = makeItem(10000, []);
    const items = [wine, makeItem(30000, [alice.participant_id])];
    const discount = { discount_amount: 4000 };
    const bill = sharesOf(items, [alice, bob], 10, discount);
    // 10.000 + 1.000 of tip - 1.000 of discount
    expect(bill.unassigned.amount).toBe(10000);
    expect(byName(bill, "share")).toEqual({ Alice: 30000, Bob: 0 });
    const later = sharesOf([{ ...wine, assignee_ids: [bob.participant_id] }, items[1]], [alice, bob], 10, discount);
    expect(byName(later, "share")).toEqual({ Alice: 30000, Bob: 10000 });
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
      unassigned: { count: 1, amount: 110 },
    });
  });
});

describe("calculateShares: the payer", () => {
  const all = [alice.participant_id, bob.participant_id, charlie.participant_id];

  it("takes what the others' rounding leaves", () => {
    // 100 / 3: 33 for the others, 34 for the payer
    const bill = sharesOf([makeItem(100, all)], [alice, bob, charlie], 0, { payer_id: charlie.participant_id });
    expect(byName(bill, "share")).toEqual({ Alice: 33, Bob: 33, Charlie: 34 });
    // 200 / 3 = 66,67: 67 for the others
    const more = sharesOf([makeItem(200, all)], [alice, bob, charlie], 0, { payer_id: charlie.participant_id });
    expect(byName(more, "share")).toEqual({ Alice: 67, Bob: 67, Charlie: 66 });
  });

  it("with no payer, whoever has the largest share does; by name when tied", () => {
    const items = [makeItem(100, all), makeItem(1000, [bob.participant_id])];
    expect(byName(sharesOf(items, [charlie, alice, bob]), "share")).toEqual({ Alice: 33, Bob: 1034, Charlie: 33 });
    expect(byName(sharesOf([items[0]], [charlie, bob, alice]), "share")).toEqual({ Alice: 34, Bob: 33, Charlie: 33 });
  });

  it("owes nothing when they had nothing: then it goes to the largest share", () => {
    const item = makeItem(101, [alice.participant_id, bob.participant_id]);
    const bill = sharesOf([item], [alice, bob, charlie], 0, { payer_id: charlie.participant_id });
    expect(byName(bill, "share")).toEqual({ Alice: 50, Bob: 51, Charlie: 0 });
  });

  it("never goes below zero: what they can't take, the largest share does", () => {
    // 0,5 each: 1 for three of them is already over the 2
    const dani = makeParticipant("Dani", "dani-uuid");
    const bill = sharesOf([makeItem(2, [...all, dani.participant_id])], [alice, bob, charlie, dani], 0, { payer_id: dani.participant_id });
    expect(byName(bill, "share")).toEqual({ Alice: 0, Bob: 1, Charlie: 1, Dani: 0 });
  });

  it("the peso they take shows in their tip, or in their discount, never in an item only they had", () => {
    const own = makeItem(5000, [charlie.participant_id]);
    const items = [own, makeItem(100, all)];
    const payer = { payer_id: charlie.participant_id };
    const charlies = (bill: BillShares) => bill.participants[2];
    const tipped = charlies(sharesOf(items, [alice, bob, charlie], 10, payer));
    // 110 / 3 = 36,67: 37 for the others and 5.536 for the payer, who had 5.033,33 and 503,33 of tip
    expect(tipped).toMatchObject({ share: 5536, subtotal: 5033, tip: 503 });
    const discounted = charlies(sharesOf(items, [alice, bob, charlie], 0, { ...payer, discount_amount: 1000 }));
    expect(discounted.items[0].cost).toBe(5000);
    expect(discounted.share).toBe(discounted.subtotal - discounted.billDiscount);
    const plain = charlies(sharesOf(items, [alice, bob, charlie], 0, payer));
    expect(plain.items.map((item) => item.cost)).toEqual([5000, 34]);
  });
});

describe("calculateShares: on many bills", () => {
  /** The same bills on every run. */
  let seed = 1;
  function random(n: number): number {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return Math.floor((seed / 2147483648) * n);
  }
  function discount() {
    const kind = random(3);
    return { discount_percentage: kind === 1 ? random(101) : null, discount_amount: kind === 2 ? random(9000) : null };
  }
  const names = ["Zoe", "Ana", "Ñandú", "Beto", "Coti", "Maxi"];
  function randomBill(): BillToSplit {
    const participants = names.slice(0, random(7)).map((name) => makeParticipant(name, `id-${name}`));
    const ids = participants.map((p) => p.participant_id);
    const items = Array.from({ length: random(7) }, () => {
      // Often tiny, where a peso weighs most
      const item = makeItem(random(2) ? random(20) : random(30000), ids.filter(() => random(2)), 1 + random(6));
      return {
        ...item,
        split: (["equal", "units", "portions"] as const)[random(3)],
        units: Object.fromEntries(ids.filter(() => !random(3)).map((id) => [id, 2 + random(5)])),
        // Sometimes beyond the quantity
        portions: Object.fromEntries(item.assignee_ids.map((id) => [id, [1, 2, 3, 4, 5].filter((n) => n === 1 || !random(3))])),
        ...discount(),
      };
    });
    const whole = discount();
    return {
      participants,
      items,
      tip_percentage: random(3) ? 10 : random(101),
      ...whole,
      discount_cap: whole.discount_percentage !== null && random(2) ? random(9000) : null,
      payer_id: random(2) && ids.length > 0 ? ids[random(ids.length)] : null,
    };
  }

  it("the shares and what is pending add up to the total, every line to its share, and nothing is negative", () => {
    for (let n = 0; n < 20000; n++) {
      const bill = randomBill();
      const { participants, items, subtotal, itemDiscounts, billDiscount, tip, total, unassigned } = calculateShares(bill);
      expect(sum(participants.map((p) => p.share)) + unassigned.amount).toBe(total);
      expect(subtotal - itemDiscounts - billDiscount + tip).toBe(total);
      expect(sum(items.map((item) => item.cost))).toBe(subtotal - itemDiscounts);
      expect(unassigned.amount).toBeGreaterThanOrEqual(0);
      for (const p of participants) {
        expect(sum(p.items.map((item) => item.amount))).toBe(p.subtotal);
        expect(sum(p.items.map((item) => item.discount))).toBe(p.itemDiscounts);
        expect(p.subtotal - p.itemDiscounts - p.billDiscount + p.tip).toBe(p.share);
        expect(p.items.every((item) => item.cost === item.amount - item.discount)).toBe(true);
        expect(Math.min(0, p.share, p.billDiscount, p.tip, ...p.items.flatMap((item) => [item.amount, item.discount, item.cost]))).toBe(0);
        if (p.items.length === 0) {
          expect(p).toMatchObject({ share: 0, tip: 0, billDiscount: 0 });
        }
      }
    }
  });
});
