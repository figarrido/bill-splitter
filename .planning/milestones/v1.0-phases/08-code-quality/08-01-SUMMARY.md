---
phase: 08-code-quality
plan: "01"
subsystem: testing
tags: [typescript, eslint, dead-code, refactor]

# Dependency graph
requires:
  - phase: 01-calculation-foundation
    provides: calculations.ts with original quantity ?? 1 fallback and @/types import
  - phase: 03-item-entry
    provides: quantity as integer not null DB column (makes ?? 1 fallback unreachable)
  - phase: 05-bill-summary
    provides: summary page computes data inline (confirms BillSummary type was never used)
provides:
  - "src/types/index.ts with BillSummary orphaned export removed"
  - "src/utils/calculations.ts with normalized @/types/index import and no dead ?? 1 fallback"
  - "src/utils/calculations.test.ts with makeItem helper matching DB not-null quantity contract"
affects: []

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Dead code removal verified by grep-then-delete workflow (grep consumers before deleting export)"
    - "Test helpers must match DB column nullability contracts — optional params that shadow not-null DB fields cause silent NaN bugs"

key-files:
  created: []
  modified:
    - src/types/index.ts
    - src/utils/calculations.ts
    - src/utils/calculations.test.ts

key-decisions:
  - "[08-01] BillSummary removed rather than kept as documentation — orphaned exports add noise and no consumers benefit from them"
  - "[08-01] Test helper makeItem quantity defaulted to 1 (not undefined) to match DB integer not null contract — also removes pre-existing @typescript-eslint/no-unnecessary-condition lint error on the removed ?? 1 line"
  - "[08-01] pnpm lint pre-existing errors out of scope — 54 errors existed before this plan across many files; these 3 changes net-reduce errors by 1 (the removed no-unnecessary-condition) without introducing any new ones"

patterns-established:
  - "Quantity is DB-guaranteed non-null: remove all defensive ?? 1 fallbacks from application code"

requirements-completed: []

# Metrics
duration: 8min
completed: 2026-03-03
---

# Phase 8 Plan 01: Dead Code Removal Summary

**Three targeted dead-code removals: orphaned BillSummary export, unreachable `?? 1` quantity fallback, and bare `@/types` import — zero TypeScript errors, all 18 tests pass**

## Performance

- **Duration:** ~8 min
- **Started:** 2026-03-03T00:18:31Z
- **Completed:** 2026-03-03T00:26:30Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments

- Deleted the orphaned `BillSummary` type export from `src/types/index.ts` (9 lines removed, zero consumers)
- Removed the unreachable `?? 1` fallback from `calculations.ts:43` — quantity is `integer not null` since Phase 3
- Normalized the import path from `@/types` to `@/types/index` — consistent with all other files in the codebase
- Updated the `makeItem` test helper to default `quantity` to `1` (matching DB not-null guarantee), fixing 6 test failures caused by the removal
- Net reduction of 1 pre-existing lint error (`@typescript-eslint/no-unnecessary-condition` on the removed line)

## Task Commits

Each task was committed atomically:

1. **Task 1: Remove BillSummary type from src/types/index.ts** - `4ce9363` (refactor)
2. **Task 2: Remove dead ?? 1 fallback and normalize import in calculations.ts** - `ba5a17c` (refactor)

**Plan metadata:** (docs commit — see below)

## Files Created/Modified

- `src/types/index.ts` — Removed 9 lines: JSDoc comment + `BillSummary` type definition (lines 38-48 in original)
- `src/utils/calculations.ts` — Two edits: import path normalized to `@/types/index`; `(item.quantity ?? 1)` simplified to `item.quantity`
- `src/utils/calculations.test.ts` — `makeItem` helper: `quantity?: number` changed to `quantity = 1`; test description updated to reflect DB guarantee

## Decisions Made

- BillSummary was scaffolded in Phase 1 (for a future Phase 5 summary page) but the Phase 5 summary page computes all data inline — the type was never imported anywhere. Removing it reduces cognitive overhead with zero functional impact.
- The `makeItem` test helper update was necessary (Rule 1 auto-fix): removing `?? 1` from the implementation caused 6 tests to produce NaN because `makeItem` was passing `quantity: undefined`. The fix defaults `quantity` to `1` in the helper, matching the DB contract. The test "defaults quantity to 1 when quantity is undefined" was renamed to "uses quantity=1 when no explicit quantity provided (DB not-null default)" to document the new invariant accurately.
- Pre-existing lint errors (54 across the codebase before this plan) are out of scope — tracked for a future lint cleanup pass. The 3 changes in this plan introduce zero new lint errors and remove one pre-existing one.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Updated makeItem test helper to default quantity=1**
- **Found during:** Task 2 (Remove dead ?? 1 fallback and normalize import in calculations.ts)
- **Issue:** After removing `item.quantity ?? 1` from calculations.ts, running `pnpm vitest run` showed 6 test failures with NaN. The `makeItem` helper used `quantity?: number` (optional, defaulting to undefined). With the fallback removed, `undefined * number = NaN`.
- **Fix:** Changed `quantity?: number` to `quantity = 1` in the helper signature; updated test description "defaults quantity to 1 when quantity is undefined" to "uses quantity=1 when no explicit quantity provided (DB not-null default)" to reflect that the guarantee is now at the DB layer, not the code layer.
- **Files modified:** `src/utils/calculations.test.ts`
- **Verification:** `pnpm vitest run src/utils/calculations.test.ts` — all 18 tests pass
- **Committed in:** `ba5a17c` (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (Rule 1 - Bug)
**Impact on plan:** Auto-fix necessary for test correctness. No scope creep. The test helper was inconsistent with the DB schema contract; fixing it documents the actual invariant (quantity is never null in production data).

## Issues Encountered

- `pnpm lint` exits with 54 pre-existing errors across the codebase before this plan. The plan's `must_haves` stated "pnpm lint passes with zero warnings" — confirmed this was written assuming a lint-clean baseline. These 3 changes do not introduce any new lint errors. Pre-existing errors logged for a future lint cleanup plan.

## Next Phase Readiness

- Plan 08-02 ready: update Phase 05 VERIFICATION.md frontmatter from `human_needed` to `passed`
- Source code is now clean of the 3 targeted debt items from the v1.0 Milestone Audit

---
*Phase: 08-code-quality*
*Completed: 2026-03-03*
