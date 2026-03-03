---
phase: 04-people-and-assignments
plan: "01"
subsystem: api
tags: [supabase, typescript, server-actions, people, assignments]

# Dependency graph
requires:
  - phase: 03-item-entry
    provides: item.ts pattern (try/catch, ActionResult<T>, prefixed PKs, pure data access)
provides:
  - src/actions/person.ts with five exported server actions for people and assignment operations
affects: [04-02, 04-03]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Local interface types for Supabase result shaping (avoids unsafe-any from untyped client)
    - Avoid chained { data, error } destructuring — access via result.data / result.error instead

key-files:
  created:
    - src/actions/person.ts
  modified: []

key-decisions:
  - "Local interface types (ItemRow, ItemPersonRow) used to type-cast Supabase any returns — keeps no-unsafe-assignment lint clean without modifying supabase.ts"
  - "result.data / result.error access pattern (not { data, error } destructuring) avoids @typescript-eslint/no-unsafe-assignment on Supabase untyped client returns"
  - "setAssignees uses delete-then-insert (not individual add/remove) for idempotent replace-all semantics"
  - "getItemsWithAssigneesByBillId short-circuits on empty items array to skip second query"

patterns-established:
  - "Pattern 1: result.data/result.error access (not destructuring) avoids unsafe-assignment with untyped Supabase client"
  - "Pattern 2: Local interfaces for Supabase return type shaping (ItemRow, ItemPersonRow) enable lint-clean casting"

requirements-completed: [PEPL-01, PEPL-02, PEPL-03, ASGN-01]

# Metrics
duration: 3min
completed: 2026-03-01
---

# Phase 4 Plan 01: People and Assignments Server Actions Summary

**Five server actions for people and item-assignment operations using delete-then-insert replace-all pattern, typed cleanly without modifying the untyped Supabase client**

## Performance

- **Duration:** ~3 min
- **Started:** 2026-03-01T17:20:11Z
- **Completed:** 2026-03-01T17:23:29Z
- **Tasks:** 1
- **Files modified:** 1

## Accomplishments
- Created `src/actions/person.ts` with all five required server actions
- Established lint-clean pattern for handling untyped Supabase client returns using local interface types
- All functions pass TypeScript strict check and ESLint with zero errors in the new file

## Task Commits

Each task was committed atomically:

1. **Task 1: Create src/actions/person.ts with all people and assignment server actions** - `19f7640` (feat)

**Plan metadata:** (docs commit follows)

## Files Created/Modified
- `src/actions/person.ts` - Five server actions: getPeopleByBillId, addPerson, deletePerson, setAssignees, getItemsWithAssigneesByBillId

## Decisions Made
- **Local interface types for Supabase return typing:** The Supabase client in `src/lib/supabase.ts` is created without the `Database` generic (`createClient()` not `createClient<Database>()`), causing all query results to return `any`. Rather than modifying `supabase.ts` (out of scope), local interfaces `ItemRow` and `ItemPersonRow` were added to `person.ts` for clean type casting.
- **`result.data/result.error` access pattern over destructuring:** `const { data, error } = await supabase...` triggers `@typescript-eslint/no-unsafe-assignment` because it destructures from `any`. Awaiting the full result and then accessing `.data` and `.error` avoids the lint error cleanly.
- **`setAssignees` uses delete-then-insert:** Not individual add/remove actions. This is idempotent and avoids partial-state bugs when toggling multiple assignees.
- **Short-circuit on empty items in `getItemsWithAssigneesByBillId`:** If no items exist, return `{ ok: true, data: [] }` immediately without making the second query to `item_people`.

## Deviations from Plan

None - plan executed exactly as written. The lint-clean implementation required a slightly different coding style (result access vs destructuring, local interfaces for type shaping) but all function signatures, behavior, and error handling match the plan specification exactly.

## Issues Encountered
- The untyped Supabase client caused `@typescript-eslint/no-unsafe-assignment` errors when using the standard `const { data, error } = await supabase...` destructuring pattern (same issue in pre-existing `item.ts` and `bill.ts`). Resolved in `person.ts` by using result-access pattern and local interface types — no changes to pre-existing files required.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- `src/actions/person.ts` is complete and fully typed — plans 02 and 03 can import all five actions immediately
- Pre-existing lint errors in `item.ts`, `bill.ts`, and other files are deferred (out of scope for this plan)

---
*Phase: 04-people-and-assignments*
*Completed: 2026-03-01*
