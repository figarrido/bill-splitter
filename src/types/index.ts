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
export type Participant = Database["public"]["Tables"]["participants"]["Row"];
export type ItemParticipant = Database["public"]["Tables"]["item_participants"]["Row"];

// ---------------------------------------------------------------------------
// Application-level types
// ---------------------------------------------------------------------------

/**
 * An item enriched with the list of participant IDs assigned to it.
 * Used in the bill editor and for summary calculation.
 */
export type ItemWithAssignees = Item & {
  assignee_ids: string[];
};

/** What the view link shows of a bill, as the database function `view_bill` returns it. */
export type ViewParticipant = Pick<Participant, "participant_id" | "name">;
export type ViewItem = Pick<ItemWithAssignees, "item_id" | "name" | "price" | "quantity" | "assignee_ids">;
export interface BillView {
  name: string;
  tip_percentage: number;
  is_organizer: boolean;
  participants: ViewParticipant[];
  items: ViewItem[];
}

/**
 * Per-participant total computed by the calculation layer.
 * `total` is the sum of that participant's share of each assigned item.
 */
export interface ParticipantTotal {
  participant: ViewParticipant;
  total: number;
}

// ---------------------------------------------------------------------------
// Form / action input types
// ---------------------------------------------------------------------------

export interface CreateBillInput {
  name: string;
}

export interface AddItemInput {
  bill_id: string;
  name: string;
  price: number;
}

export interface UpdateItemInput {
  item_id: string;
  name?: string;
  price?: number;
  quantity?: number;
}

export interface AddParticipantInput {
  bill_id: string;
  name: string;
}

/** Replace the full set of assignees for a single item. */
export interface SetAssigneesInput {
  item_id: string;
  participant_ids: string[];
}

// ---------------------------------------------------------------------------
// Server action response wrapper
// ---------------------------------------------------------------------------

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };
