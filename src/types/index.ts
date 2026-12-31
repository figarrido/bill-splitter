// Shared TypeScript types for Splitner
//
// DB row types are derived from the auto-generated database.types.ts.
// Regenerate with: pnpm gen-types

import type { Database } from "./database.types";
import type { Dictionary } from "@/dictionaries/es";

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

/** How many units of an item each participant had, by id: only of those who had other than one. */
export type Units = Partial<Record<string, number>>;
/** Which portions of an item each participant shared, by id, from 1: only when it is split by portions. */
export type Portions = Partial<Record<string, number[]>>;
/** The ways to split an item: equally, by how many units each had, or each portion among its own people. */
export type Split = "equal" | "units" | "portions";

/** Who had an item and how it is split among them: saved together. */
export interface Assignment {
  assignee_ids: string[];
  units?: Units;
  /** Missing, like `portions`, while the database is behind the app: see `splitOf`. */
  split?: Split;
  portions?: Portions;
}

/**
 * An item enriched with who had it and how it is split.
 * Used in the bill editor and for summary calculation.
 */
export type ItemWithAssignees = Omit<Item, "split"> & Assignment;

/** What the view link shows of a bill, as the database function `view_bill` returns it. */
export type ViewParticipant = Pick<Participant, "participant_id" | "name"> & {
  /** What their share was when the organizer marked them as settled. Null for not; missing while the database is behind the app. */
  settled_amount?: number | null;
};
/** A percentage, an amount or none. Missing while the database is behind the app. */
export type Discount = Partial<Pick<Item, "discount_percentage" | "discount_amount">>;
/** A bill's percentage can have a cap: the most it takes off. */
export type BillDiscount = Partial<Pick<Bill, "discount_percentage" | "discount_amount" | "discount_cap">>;
export type ViewItem = Pick<ItemWithAssignees, "item_id" | "name" | "price" | "quantity"> & Assignment & Discount;
/** How to pay a participant back, each one optional. Personal data: never in a log, a URL or the link preview. */
export type PaymentDetails = Partial<Pick<
  Participant,
  "payment_link" | "transfer_name" | "transfer_rut" | "transfer_bank" | "transfer_account_type" | "transfer_account_number" | "transfer_email"
>>;
export interface BillView extends BillDiscount {
  /** How to pay the payer; null without one. Missing while the database is behind the app. */
  payment?: PaymentDetails | null;
  /** Missing while the database is behind the app. */
  payer_id?: string | null;
  /** Missing while the database is behind the app. */
  created_at?: string;
  name: string;
  tip_percentage: number;
  is_organizer: boolean;
  participants: ViewParticipant[];
  items: ViewItem[];
}

/** What `calculateShares` needs of a bill. */
export type BillToSplit = Pick<BillView, "items" | "participants" | "tip_percentage" | "payer_id" | keyof BillDiscount>;

/** What an item costs, or a participant's part of it: `cost` is `amount` less `discount`. */
export interface ItemAmounts {
  item_id: string;
  amount: number;
  discount: number;
  cost: number;
}

/** One participant's amounts. `items` holds their part of each item they had; `subtotal` is their sum before discounts. */
export interface ParticipantShare {
  participant: ViewParticipant;
  items: ItemAmounts[];
  subtotal: number;
  itemDiscounts: number;
  billDiscount: number;
  tip: number;
  share: number;
}

/** Every amount of a bill. `participants` and `items` keep the bill's order. */
export interface BillShares {
  participants: ParticipantShare[];
  items: ItemAmounts[];
  subtotal: number;
  itemDiscounts: number;
  billDiscount: number;
  tip: number;
  total: number;
  /** Items with something nobody has claimed, and what is pending because of it: its cost, less its part of the discount, and its tip. */
  unassigned: { count: number; amount: number };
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

/** Which text of the dictionaries says what went wrong: actions never return the text itself. */
export type ErrorCode = keyof Dictionary["errors"];

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: ErrorCode };
