---
phase: 02-bill-persistence
plan: "02"
subsystem: api
tags: [supabase, next.js, server-actions, typescript, bill-crud]

# Dependency graph
requires:
  - phase: 02-bill-persistence
    provides: "tip_percentage integer column on bills table, updated TypeScript database types"
  - phase: 01-calculation-foundation
    provides: "ActionResult type and Bill type in src/types/index.ts"
provides:
  - "createBill server action: inserts bill row, returns Bill with share_token"
  - "getBillByShareToken server action: fetches bill by share_token URL identifier"
  - "updateBillName server action: updates bill name with non-empty validation"
  - "updateBillTip server action: updates tip_percentage with 0-100 integer validation"
  - "deleteBill server action: removes bill row, DB cascade handles relations"
affects: [02-bill-persistence, 03-items, ui, pages]

# Tech tracking
tech-stack:
  added: []
  patterns: [server-actions, action-result-wrapper, input-validation-before-db]

key-files:
  created:
    - src/lib/bill-actions.ts
  modified: []

key-decisions:
  - "Pure data-access file: no revalidatePath or redirect imports — those belong in calling page/component"
  - "PGRST116 error code explicitly mapped to 'Bill not found' in getBillByShareToken"
  - "updateBillName validates with name.trim() to reject whitespace-only strings"
  - "updateBillTip uses Number.isInteger check to reject floats before DB write"
  - "Catch-all try/catch wraps each Supabase call to prevent uncaught exceptions from leaking to UI"

patterns-established:
  - "Server action pattern: 'use server' directive + try/catch + ActionResult<T> return type"
  - "Validation-before-DB: validate inputs and return early error before any Supabase call"
  - "PGRST116 handling: check error.code for not-found before generic error.message"

requirements-completed: [BILL-01, BILL-03, BILL-04, TIP-01]

# Metrics
duration: 1min
completed: 2026-02-27
---

# Phase 2 Plan 02: Bill Persistence — Bill Server Actions Summary

**Five Next.js Server Actions for bill CRUD in src/lib/bill-actions.ts: create, read-by-share-token, update name, update tip, and delete — all returning ActionResult<Bill> with input validation and PGRST116 error handling**

## Performance

- **Duration:** ~1 min
- **Started:** 2026-02-27T20:33:30Z
- **Completed:** 2026-02-27T20:34:22Z
- **Tasks:** 1
- **Files modified:** 1

## Accomplishments

- Created `src/lib/bill-actions.ts` with `'use server'` directive enabling Next.js Server Actions
- Implemented `createBill` — inserts `{ name }`, lets DB generate `share_token` UUID and `tip_percentage` default
- Implemented `getBillByShareToken` — queries by share_token with explicit PGRST116 → 'Bill not found' mapping
- Implemented `updateBillName` — validates non-empty (trims whitespace) before DB update
- Implemented `updateBillTip` — validates 0-100 integer range before DB update
- Implemented `deleteBill` — deletes by `bill_id`, DB cascade removes items/people/item_people
- All 5 functions return `ActionResult<T>`, never throw; TypeScript compiles cleanly; 19 tests still passing

## Task Commits

Each task was committed atomically:

1. **Task 1: Create bill-actions.ts with CRUD server actions** - `164313a` (feat)

**Plan metadata:** (docs commit to follow)

## Files Created/Modified

- `src/lib/bill-actions.ts` - Five exported async server actions for bill CRUD, importing from `@/lib/supabase` and `@/types/index` only

## Decisions Made

- Kept the file as pure data access — no `revalidatePath` or `redirect` imports; those belong in the calling page or component, keeping this layer testable and decoupled
- Explicitly checked `error.code === 'PGRST116'` in `getBillByShareToken` to return the user-friendly 'Bill not found' instead of the raw Supabase error message
- Used `name.trim()` check in `updateBillName` to reject whitespace-only strings consistently with the plan spec
- Used `Number.isInteger()` + range check in `updateBillTip` to reject floats (e.g., 10.5) that would violate the integer-only philosophy for monetary-related values

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- `src/lib/bill-actions.ts` is ready for import by pages in plans 02-03 and 02-04
- All 5 actions are typed with `ActionResult<Bill>` — UI can discriminate on `result.ok`
- No circular dependencies: file imports only from `@/lib/supabase` and `@/types/index`
- No blockers

---
*Phase: 02-bill-persistence*
*Completed: 2026-02-27*

## Self-Check: PASSED

- FOUND: src/lib/bill-actions.ts
- FOUND: commit 164313a
- FOUND: 02-02-SUMMARY.md
