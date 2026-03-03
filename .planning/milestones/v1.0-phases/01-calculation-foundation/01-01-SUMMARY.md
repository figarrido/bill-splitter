---
phase: 01-calculation-foundation
plan: "01"
subsystem: calculations
tags: [vitest, intl-numberformat, integer-math, clp, tdd]

# Dependency graph
requires: []
provides:
  - "calculatePersonSubtotals(items, people): PersonTotal[] — equal split with alphabetical-name remainder"
  - "calculateTipShares(personSubtotals, billSubtotal, tipAmount): PersonTotal[] — proportional, sum-exact"
  - "formatCurrency(cents): string — CLP locale via Intl.NumberFormat, single config point"
  - "ItemWithAssignees.quantity?: number — forward-compat field for Phase 3 DB column"
affects:
  - "03-item-entry"
  - "04-assignment-ui"
  - "05-bill-summary"
  - "06-sharing"

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Integer-only arithmetic: all monetary values in cents (pesos for CLP), Math.floor only, no toFixed or /100"
    - "Intl.NumberFormat at module level: single formatter instance, LOCALE/CURRENCY constants for easy reconfiguration"
    - "Alphabetical remainder for equal splits: sort assignees by person.name (localeCompare), not by UUID"
    - "Last-person residual for tip rounding: last person in array absorbs accumulated floor() error, sum exactly equals tipAmount"
    - "quantity ?? 1 default: forward-compat with Phase 3 DB column, defaults to 1 until column exists"

key-files:
  created:
    - "src/lib/calculations.ts"
    - "src/lib/calculations.test.ts"
  modified:
    - "src/types/index.ts"

key-decisions:
  - "Alphabetical remainder goes to first person by name (not UUID): UUIDs sort differently from names; name-sort is deterministic and user-facing"
  - "Last-person absorbs tip rounding: ensures sum(tip shares) === tipAmount exactly regardless of how many people"
  - "LOCALE and CURRENCY constants at top of calculations.ts: changing locale/currency requires editing exactly two lines in one file"
  - "ItemWithAssignees.quantity optional with ?? 1 default: DB column arrives in Phase 3; calculation layer is already compatible"

patterns-established:
  - "Integer-only math: no floating-point arithmetic anywhere in the calculation layer"
  - "Module-level Intl.NumberFormat instance: avoids per-call instantiation cost"
  - "Name-based sorting for deterministic remainder assignment"

requirements-completed: [ASGN-03, TIP-03, CURR-02]

# Metrics
duration: 2min
completed: 2026-02-24
---

# Phase 1 Plan 01: Calculation Foundation Summary

**Integer-only bill-splitting math: equal-split with alphabetical-name remainder, proportional tip with sum-exact rounding, and CLP-locale currency formatter — all with 18 passing Vitest unit tests**

## Performance

- **Duration:** ~2 min
- **Started:** 2026-02-24T15:47:12Z
- **Completed:** 2026-02-24T15:48:47Z
- **Tasks:** 3 (type augmentation + RED + GREEN; no refactor needed)
- **Files modified:** 3

## Accomplishments

- Pure calculation layer with no floating-point arithmetic — all values in integer cents
- `calculatePersonSubtotals`: distributes each item's cost equally, alphabetical-name remainder to first person (not UUID-based)
- `calculateTipShares`: proportional distribution, last-person residual ensures exact sum
- `formatCurrency`: CLP locale (`es-CL`, `CLP`) via module-level `Intl.NumberFormat`; LOCALE/CURRENCY constants are the only two lines to change for a different locale
- `quantity?: number` added to `ItemWithAssignees` (forward-compatible with Phase 3 DB column)
- 18 unit tests covering all spec cases including edge cases (zero subtotal, unassigned items, odd remainders)

## Task Commits

Each task was committed atomically:

1. **RED: Failing tests + type augmentation** - `7ec0949` (test)
2. **GREEN: Implementation** - `67953e3` (feat)

_TDD plan: test commit first, then implementation commit._

## Files Created/Modified

- `src/lib/calculations.ts` - Three exported functions: `calculatePersonSubtotals`, `calculateTipShares`, `formatCurrency`
- `src/lib/calculations.test.ts` - 18 Vitest unit tests covering all specified cases
- `src/types/index.ts` - Added `quantity?: number` to `ItemWithAssignees`

## Decisions Made

- **Alphabetical remainder by name, not UUID**: The plan spec says "first alphabetically by name" — UUIDs would produce an arbitrary and confusing ordering. Tests confirm with persons whose UUID order intentionally differs from name order.
- **Last-person residual for tip**: "Last person absorbs rounding" is simpler and more predictable than "first person" — consistent with how financial rounding is typically implemented.
- **Module-level formatter**: Creating `Intl.NumberFormat` once at module load avoids repeated instantiation. The two constants (`LOCALE`, `CURRENCY`) make it trivial to switch locale without hunting for string literals.
- **`quantity ?? 1` nullish coalescing**: `undefined` and `null` both return 1; explicit `0` would return 0 (correct behavior if a zero-quantity item ever exists).

## Deviations from Plan

**Minor deviation: explicit vitest imports vs. plan's note about globals**

The plan states "Use vitest globals (describe, it, expect) — no explicit import needed per vitest.config.ts". However, the actual `vitest.config.ts` does NOT set `globals: true`, and the existing `smoke.test.ts` uses explicit imports. I matched the project's actual pattern and used explicit imports from `"vitest"`.

This is not a behavioral deviation — the tests work identically. It aligns with the project's existing convention.

**Total deviations:** 0 auto-fixes, 1 minor style alignment (explicit imports to match project convention)
**Impact on plan:** No scope change. Tests pass identically either way.

## Issues Encountered

None — plan executed smoothly. All 18 tests pass on first run after implementation.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- `src/lib/calculations.ts` is ready for Phase 3 (item entry), Phase 4 (assignment UI), and Phase 5 (bill summary) to import
- `PersonTotal`, `ItemWithAssignees`, and `BillSummary` types are defined and ready
- No blockers

---
*Phase: 01-calculation-foundation*
*Completed: 2026-02-24*

## Self-Check: PASSED

- FOUND: src/lib/calculations.ts
- FOUND: src/lib/calculations.test.ts
- FOUND: src/types/index.ts
- FOUND: .planning/phases/01-calculation-foundation/01-01-SUMMARY.md
- FOUND commit: 7ec0949 (test - RED)
- FOUND commit: 67953e3 (feat - GREEN)
