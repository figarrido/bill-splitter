---
phase: 07-ux-polish
plan: "02"
subsystem: ui
tags: [react, nextjs, keyboard-ux, item-entry]

# Dependency graph
requires:
  - phase: 03-item-entry
    provides: ItemList component with handleSubmitNewItem and price input onKeyDown handler
provides:
  - onKeyDown Enter handler on item name input in add-item row
affects: []

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Consistent onKeyDown Enter handling across all new-item inputs — name and price both call handleSubmitNewItem()"

key-files:
  created: []
  modified:
    - src/components/ItemList.tsx

key-decisions:
  - "Name input onKeyDown mirrors price input exactly — identical handler, no bespoke logic needed since handleSubmitNewItem already guards empty name"

patterns-established:
  - "Pattern: keyboard submit handler is centralized in handleSubmitNewItem(); inputs just fire it on Enter"

requirements-completed: []

# Metrics
duration: 1min
completed: 2026-03-02
---

# Phase 7 Plan 02: Enter Key Handler on Name Input Summary

**onKeyDown Enter handler added to item name input, closing keyboard UX gap — users can now submit via Enter from both name and price fields**

## Performance

- **Duration:** 1 min
- **Started:** 2026-03-02T23:05:38Z
- **Completed:** 2026-03-02T23:06:45Z
- **Tasks:** 1
- **Files modified:** 1

## Accomplishments

- Added `onKeyDown` prop to the add-item row name input in `ItemList.tsx`
- Enter key in the name field now calls `handleSubmitNewItem()`, same as the price field
- Keyboard entry flow is now symmetric: name Enter or price Enter both submit the row

## Task Commits

Each task was committed atomically:

1. **Task 1: Add onKeyDown Enter handler to name input** - `9781711` (feat)

**Plan metadata:** (docs commit pending)

## Files Created/Modified

- `/Users/fgarridob/projects/bill-splitter/src/components/ItemList.tsx` - Added `onKeyDown` prop after `onChange` on the name `<input>` in the add-item row

## Decisions Made

- Name input `onKeyDown` is byte-for-byte identical to the price input's handler — no special logic needed since `handleSubmitNewItem()` already guards empty names with a silent early return

## Deviations from Plan

None - plan executed exactly as written.

Note: Pre-existing lint errors were found across the codebase (ItemList.tsx lines 82, 96 and other files). These are out of scope — they existed before this change and are not caused by the task's modifications. They are documented in deferred-items.md.

## Issues Encountered

- `pnpm lint` exits non-zero due to pre-existing lint errors across the codebase (not introduced by this change). Verified by stashing changes and confirming the same errors existed before the edit. My specific change introduces zero new lint issues.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Phase 7 UX polish is now complete (both 07-01 home navigation links and 07-02 Enter key handler delivered)
- Phase 8 (if any) can proceed without blockers

---
*Phase: 07-ux-polish*
*Completed: 2026-03-02*

## Self-Check: PASSED

- `src/components/ItemList.tsx` — FOUND
- `.planning/phases/07-ux-polish/07-02-SUMMARY.md` — FOUND
- Commit `9781711` — FOUND
