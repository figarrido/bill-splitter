// Shared TypeScript types for the bill-splitter app
//
// DB row types are derived from the auto-generated database.types.ts.
// Regenerate with: pnpm gen-types

import type { Database } from "./database.types";

// ---------------------------------------------------------------------------
// Database row types (derived from generated schema)
// ---------------------------------------------------------------------------

export type Bill = Database["public"]["Tables"]["bills"]["Row"];
export type Item = Database["public"]["Tables"]["items"]["Row"];
export type Person = Database["public"]["Tables"]["people"]["Row"];
export type ItemPerson = Database["public"]["Tables"]["item_people"]["Row"];

// ---------------------------------------------------------------------------
// Application-level types
// ---------------------------------------------------------------------------

/**
 * An item enriched with the list of person IDs assigned to it.
 * Used in the bill editor and for summary calculation.
 */
export type ItemWithAssignees = Item & {
  assignee_ids: string[];
};

/**
 * Per-person total computed by the calculation layer.
 * `total_cents` is the sum of that person's share of each assigned item.
 */
export type PersonTotal = {
  person: Person;
  total_cents: number;
};

/**
 * Full computed summary for a bill.
 * `has_unassigned_items` is true when at least one item has no assignees.
 */
export type BillSummary = {
  bill: Bill;
  people: Person[];
  items: ItemWithAssignees[];
  totals: PersonTotal[];
  has_unassigned_items: boolean;
};

// ---------------------------------------------------------------------------
// Form / action input types
// ---------------------------------------------------------------------------

export type CreateBillInput = {
  name: string;
};

export type AddItemInput = {
  bill_id: string;
  name: string;
  price_cents: number;
};

export type UpdateItemInput = {
  item_id: string;
  name?: string;
  price_cents?: number;
};

export type AddPersonInput = {
  bill_id: string;
  name: string;
};

/** Replace the full set of assignees for a single item. */
export type SetAssigneesInput = {
  item_id: string;
  person_ids: string[];
};

// ---------------------------------------------------------------------------
// Server action response wrapper
// ---------------------------------------------------------------------------

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };
