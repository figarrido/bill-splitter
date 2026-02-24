# Bill Splitter

## What This Is

A web app for splitting restaurant and bar bills by item. Users create a bill, add its line items with prices and optional quantities, assign each item to one or more participants, add a tip, and see exactly how much each person owes. Built for groups of friends where one person pays the full bill upfront.

## Core Value

The bill entry must feel effortless — keyboard-driven flow so fast that filling in 10 items feels no slower than reading the physical receipt.

## Requirements

### Validated

<!-- Shipped and confirmed valuable. -->

- ✓ PostgreSQL schema — `bills`, `items`, `people`, `item_people` tables with constraints, indexes, and RLS — existing
- ✓ TypeScript types — auto-generated DB types + app-level types (`Bill`, `Item`, `Person`, `ItemWithAssignees`, `BillSummary`, `ActionResult<T>`) — existing
- ✓ Supabase client setup (`src/lib/supabase.ts`) — existing
- ✓ Next.js App Router scaffold — existing

### Active

<!-- Current scope. Building toward these. -->

**Item Entry UX**
- [ ] Tab key moves focus between item name and price fields
- [ ] Enter key submits the item and opens a fresh row for the next one
- [ ] Duplicate detection: same name + price → increments quantity instead of creating new row
- [ ] Quantity field on each item (default 1, editable)
- [ ] Running bill total (subtotal) always visible while adding items

**Tip**
- [ ] Tip field on the bill (percentage-based, default 10%)
- [ ] Tip distributed proportionally to each person's subtotal

**People & Assignment**
- [ ] Add participants to a bill by name
- [ ] Person names unique within a bill (enforced client + DB)
- [ ] Assignment matrix: checkbox grid (items as rows, people as columns)
- [ ] Warn when an item has no assignees (blocks bill from being considered complete)

**Summary & Persistence**
- [ ] Per-person totals: subtotal + proportional tip share
- [ ] Bills stored in Supabase, accessible by URL via `share_token`
- [ ] Shareable link for read-only summary view
- [ ] Home page listing recent bills with "Create Bill" CTA

**Currency**
- [ ] CLP-first: whole-number price input, no decimals by default
- [ ] Currency abstracted so other locales can be supported later

### Out of Scope

<!-- Explicit boundaries. Includes reasoning to prevent re-adding. -->

- Payer tracking (who paid the bill) — deferred to v2; v1 just shows totals owed
- Multiple payers / partial payment settlement — future version
- Custom split percentages — equal splits only in v1
- User authentication / accounts — share_token access control is sufficient for MVP
- Multiple currencies on one bill — single currency per bill
- Tax handling — tip covers the Chilean boleta use case; tax line deferred

## Context

- **Existing foundation:** DB schema + TS types are already committed. All application code (server actions, components, pages, calculation logic) remains to be built.
- **Primary market:** Chile — CLP (no decimal places), 10% tip is the standard restaurant convention.
- **Physical bill comparison:** The running subtotal visible during item entry lets the user verify their input matches the paper bill before proceeding to assignment.
- **Data model note:** Prices stored as integers (cents/minimum unit) to avoid floating-point rounding errors. CLP has no fractional currency, so for CLP `price_cents` is simply the peso amount.

## Constraints

- **Tech stack**: Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, Supabase — locked in, no changes
- **Package manager**: pnpm — locked in
- **No auth in MVP**: Access control via `share_token` UUID in URLs
- **Rounding rule**: Integer division remainder in even splits goes to the first person alphabetically (deterministic)

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Prices as integers (cents) | Eliminates floating-point rounding errors in splits | — Pending |
| No auth, share_token access | Reduces friction for v1; friends don't need accounts to view | — Pending |
| Tip proportional to subtotal | Fairest split — heavy eaters pay more tip | — Pending |
| Item deduplication by name+price | Speeds up entry for repeated items (e.g., 4× beer) | — Pending |
| CLP-first, extensible currency | Build for real use case now, don't over-engineer for future | — Pending |

---
*Last updated: 2026-02-24 after initialization*
