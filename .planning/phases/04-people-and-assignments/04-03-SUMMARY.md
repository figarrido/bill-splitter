---
phase: 04-people-and-assignments
plan: "03"
subsystem: ui
tags: [react, nextjs, supabase, tailwind, optimistic-update]

# Dependency graph
requires:
  - phase: 04-01
    provides: DB schema and server actions for people and item_people (getItemsWithAssigneesByBillId, setAssignees, getPeopleByBillId)
  - phase: 04-02
    provides: PeopleSection controlled component with onAdd/onRemove callbacks
provides:
  - ItemList extended with people prop, assignment chips per row, and orange dot unassigned indicator
  - Edit page as state coordinator: people state, PeopleSection rendering, unassigned warning banner
  - Full Phase 4 user-facing feature: people chips on items, optimistic toggle, unassigned warnings
affects:
  - 05-summary (will read ItemWithAssignees[] state pattern from ItemList)
  - any phase referencing edit page structure

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Optimistic update with functional setState + revert-on-error refetch
    - State lifted to page: people[] owned by edit page, passed down to both PeopleSection and ItemList
    - Fragment-keyed rows for multi-tr-per-item table patterns (Fragment key avoids React warning)
    - Stale assignee_ids pruned via useEffect([people]) — no refetch needed on person removal

key-files:
  created: []
  modified:
    - src/components/ItemList.tsx
    - src/app/bills/[share_token]/edit/page.tsx

key-decisions:
  - "Fragment-keyed rows (key on Fragment not tr) enables chips sub-row per item while preserving valid table structure"
  - "!loading guard removed from banner — TypeScript correctly identifies loading is always false at render point; banner suppress on load is inherently guaranteed by the if(loading) return guard above"
  - "Stale assignee_ids pruned locally via useEffect([people]) — avoids refetch when a person is removed, keeps chips in sync without a DB round-trip"
  - "Autofix applied: curly braces added to single-line if statements (curly rule); jsx prop order sorted (react/jsx-sort-props rule)"

patterns-established:
  - "Optimistic update: functional setState first, await server action, revert via refetch on error"
  - "People state threaded: edit page owns people[], passes to both child components"

requirements-completed:
  - ASGN-01
  - ASGN-02
  - SUMM-04

# Metrics
duration: 5min
completed: 2026-03-01
---

# Phase 4 Plan 03: Wire Assignments Summary

**Assignment chips on item rows with optimistic toggle, orange unassigned indicator, and bill-level warning banner — Phase 4 fully wired**

## Performance

- **Duration:** ~5 min
- **Started:** 2026-03-01T17:30:25Z
- **Completed:** 2026-03-01T17:35:00Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments

- Extended ItemList from `Item[]` to `ItemWithAssignees[]` with full chip toggle flow (optimistic update + revert on error)
- Edit page now owns `people[]` state, loading it alongside the bill and threading it to both PeopleSection and ItemList
- Orange dot per unassigned item row and bill-level orange banner appear correctly; banner is suppressed until after initial load

## Task Commits

Each task was committed atomically:

1. **Task 1: Extend ItemList with people prop and assignment chips** - `d61a13e` (feat)
2. **Task 2: Update edit page to coordinate people state, render PeopleSection, and show banner** - `15d0b57` (feat)

## Files Created/Modified

- `src/components/ItemList.tsx` - Changed items state to `ItemWithAssignees[]`, added `people` and `onUnassignedChange` props, optimistic chip toggle, per-row indicator, chips sub-row, stale-assignee cleanup effect
- `src/app/bills/[share_token]/edit/page.tsx` - Added `people[]` and `hasUnassignedItems` state, loads people in fetchBill, renders PeopleSection, threads props to ItemList, renders unassigned warning banner

## Decisions Made

- **Fragment-keyed rows:** Used `<Fragment key={item.item_id}>` wrapping main row + chips sub-row to avoid React duplicate-key warning while keeping valid table structure.
- **!loading guard removed from banner:** TypeScript correctly identifies that `loading` is always `false` at the render point (guarded above by `if (loading) return ...`). The flash-suppression is inherently provided by the loading guard — no explicit `!loading` in the condition needed.
- **Stale assignee pruning via useEffect([people]):** When a person is removed, `ItemList` updates its local `assignee_ids` by filtering against the new `people` set. No DB refetch required — the DB cascade already removed `item_people` rows.
- **Autofix (lint):** `curly` rule required braces around single-line `if` statements; `react/jsx-sort-props` required prop alphabetical ordering. Both resolved via `eslint --fix`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Added Fragment key to multi-row item pattern**
- **Found during:** Task 1 (ItemList extension)
- **Issue:** The plan used `<>` empty fragments in a `.map()` — React requires a key on the Fragment wrapper to avoid duplicate-key warnings
- **Fix:** Imported `Fragment` from React and used `<Fragment key={item.item_id}>` instead of bare `<>`; removed individual `key` props from the child `<tr>` elements since the Fragment carries the key
- **Files modified:** src/components/ItemList.tsx
- **Verification:** No React key warnings; TypeScript and ESLint clean
- **Committed in:** d61a13e (Task 1 commit)

**2. [Rule 1 - Bug] Removed redundant `!loading` from banner condition**
- **Found during:** Task 2 (edit page) — TypeScript/ESLint flagged `@typescript-eslint/no-unnecessary-condition`
- **Issue:** `loading` is always `false` when the banner code is reached (early return above handles `loading=true`), making `!loading` an always-true unnecessary condition
- **Fix:** Simplified banner guard to `{hasUnassignedItems ? (...) : null}`
- **Files modified:** src/app/bills/[share_token]/edit/page.tsx
- **Verification:** TSC and ESLint pass; flash suppression still guaranteed by early return guard
- **Committed in:** 15d0b57 (Task 2 commit)

---

**Total deviations:** 2 auto-fixed (1 React correctness, 1 redundant condition)
**Impact on plan:** Both fixes were minor correctness improvements. No scope creep.

## Issues Encountered

- Pre-existing lint errors in `src/app/bills/[share_token]/edit/page.tsx` (jsx-a11y on `<h1>` click handler) were present before this task and are out of scope per deviation rules. They are logged here for awareness.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- Phase 4 is feature-complete: people can be added, items can be assigned via chips, unassigned warnings display correctly
- The edit page holds `people[]` and exposes it — Phase 5 (summary/totals) can receive it via props or load independently
- `ItemWithAssignees[]` pattern established in ItemList matches the calculation layer's expected input type

---
*Phase: 04-people-and-assignments*
*Completed: 2026-03-01*

## Self-Check: PASSED

- FOUND: src/components/ItemList.tsx
- FOUND: src/app/bills/[share_token]/edit/page.tsx
- FOUND: .planning/phases/04-people-and-assignments/04-03-SUMMARY.md
- FOUND commit d61a13e (Task 1)
- FOUND commit 15d0b57 (Task 2)
