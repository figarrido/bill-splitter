---
phase: 03-item-entry
plan: "01"
subsystem: database
tags: [supabase, postgresql, typescript, schema-migration]

# Dependency graph
requires:
  - phase: 02-bill-persistence
    provides: items table definition and all prior migrations
provides:
  - items table with quantity column (integer not null default 1) in local DB and schema
  - database.types.ts with quantity: number (required) on items Row type
  - UpdateItemInput with quantity?: number patch field
  - ItemWithAssignees inheriting quantity from Item (no override needed)
affects:
  - 03-item-entry (all remaining plans that create/update items need quantity)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Declarative schema workflow: edit schemas/ → pnpm db:diff → pnpm db:reset → pnpm gen-types"
    - "DB column additions trigger migration generation, never hand-crafted SQL"

key-files:
  created:
    - supabase/migrations/20260228231844_add_item_quantity.sql
  modified:
    - supabase/schemas/01_tables.sql
    - src/types/database.types.ts
    - src/types/index.ts

key-decisions:
  - "[03-01] quantity column as integer not null default 1 — consistent with integer-only philosophy; no nulls, explicit default preserves existing rows"
  - "[03-01] ItemWithAssignees no longer overrides quantity — redundant now that Item (DB row type) carries quantity: number as required field"
  - "[03-01] UpdateItemInput gains quantity?: number — enables partial patch updates to quantity without requiring name/price_cents"

patterns-established:
  - "When a DB column arrives, remove any application-level type overrides that were anticipating it — DRY"
  - "All four steps must run in sequence: schema edit → db:diff → db:reset → gen-types"

requirements-completed: [ITEM-02]

# Metrics
duration: 2min
completed: 2026-02-28
---

# Phase 3 Plan 01: Add Item Quantity Column Summary

**Added `quantity integer not null default 1` to items table via declarative migration, with regenerated types eliminating the Phase 1 placeholder override in ItemWithAssignees**

## Performance

- **Duration:** ~2 min
- **Started:** 2026-02-28T23:18:17Z
- **Completed:** 2026-02-28T23:20:06Z
- **Tasks:** 1 (split into 2 atomic commits per CLAUDE.md convention)
- **Files modified:** 4

## Accomplishments

- Added `quantity integer not null default 1` to `supabase/schemas/01_tables.sql`
- Generated migration `20260228231844_add_item_quantity.sql` via `pnpm db:diff`; DB reset applied cleanly
- Regenerated `database.types.ts` — items Row now has `quantity: number` (required, not optional)
- Removed `quantity?: number` placeholder from `ItemWithAssignees` (now inherited from Item)
- Added `quantity?: number` to `UpdateItemInput` for patch operations

## Task Commits

Each change committed atomically per CLAUDE.md:

1. **DB schema + migration** - `f1c357d` (feat(db))
2. **TypeScript types** - `3713e4d` (feat(types))

**Plan metadata:** (see final commit below)

## Files Created/Modified

- `supabase/schemas/01_tables.sql` - Added `quantity integer not null default 1` to items table
- `supabase/migrations/20260228231844_add_item_quantity.sql` - Generated ALTER TABLE migration
- `src/types/database.types.ts` - Regenerated; items Row now includes `quantity: number`
- `src/types/index.ts` - Removed quantity override from ItemWithAssignees; added quantity?: number to UpdateItemInput

## Decisions Made

- DB column defined as `integer not null default 1` — consistent with the project's integer-only monetary/count philosophy; the default ensures existing rows get quantity=1 automatically
- The Phase 1 comment `// Added Phase 1 — DB column arrives Phase 3` is now removed alongside the override — it served its purpose as a forward-compatibility bridge
- Two separate commits (DB schema vs. TypeScript types) per CLAUDE.md atomic commit convention

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- `item.quantity` is now a required, typed field in both the DB and TypeScript type system
- All Phase 3 server actions and components can reference `item.quantity` without optional chaining
- 19 existing tests pass; TypeScript compiles cleanly

## Self-Check: PASSED

- supabase/schemas/01_tables.sql: FOUND
- supabase/migrations/20260228231844_add_item_quantity.sql: FOUND
- src/types/database.types.ts: FOUND (quantity: number on items Row)
- src/types/index.ts: FOUND (ItemWithAssignees clean, UpdateItemInput has quantity)
- .planning/phases/03-item-entry/03-01-SUMMARY.md: FOUND
- Commit f1c357d: FOUND
- Commit 3713e4d: FOUND

---
*Phase: 03-item-entry*
*Completed: 2026-02-28*
