---
phase: 04-people-and-assignments
plan: "02"
subsystem: ui
tags: [react, nextjs, typescript, tailwind, lucide-react, controlled-component]

# Dependency graph
requires:
  - phase: 04-people-and-assignments
    provides: src/actions/person.ts — addPerson, deletePerson server actions
  - phase: 03-item-entry
    provides: ItemList.tsx pattern — controlled inputs, loading guards, zinc styling
provides:
  - src/components/PeopleSection.tsx — controlled participant add/remove UI ready to drop into edit page
affects: [04-03]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Controlled child component — people state owned by parent, component only fires callbacks
    - Per-item loading guard (removingId: string | null) — disables individual pill button during async op
    - Boolean ternary over && for conditional JSX rendering — avoids react/jsx-no-leaked-render lint error
    - import type in separate group from value imports — satisfies import/order newlines-between rule

key-files:
  created:
    - src/components/PeopleSection.tsx
  modified: []

key-decisions:
  - "Ternary ({ condition ? <JSX /> : null }) instead of && for conditional renders — eliminates react/jsx-no-leaked-render lint errors without sacrificing readability"
  - "import type { Person } placed in its own import group below value imports — satisfies import/order newlines-between: always rule"
  - "JSX props sorted with shorthand first, callbacks last — satisfies react/jsx-sort-props warn rule (reservedFirst, callbacksLast)"

patterns-established:
  - "Pattern: Controlled child with callback props — no state duplication, parent owns source of truth"
  - "Pattern: removingId string | null for per-item async disable — scales cleanly to any list of removable items"

requirements-completed: [PEPL-01, PEPL-02, PEPL-03]

# Metrics
duration: 2min
completed: 2026-03-01
---

# Phase 4 Plan 02: PeopleSection Component Summary

**Controlled PeopleSection component with pill-based participant display, inline error handling, and per-pill async loading guards — ready to wire into the edit page**

## Performance

- **Duration:** ~2 min
- **Started:** 2026-03-01T17:25:52Z
- **Completed:** 2026-03-01T17:27:50Z
- **Tasks:** 1
- **Files modified:** 1

## Accomplishments
- Created `src/components/PeopleSection.tsx` as a `'use client'` component with zero TypeScript and lint errors
- Implemented the full add flow: empty-name guard, addPerson call, onAdd callback, input clear, inline error display
- Implemented the full remove flow: per-pill disable via removingId, deletePerson call, onRemove callback
- Applied project lint rules: import group ordering, ternary for conditional JSX, alphabetical+callback-last JSX props

## Task Commits

Each task was committed atomically:

1. **Task 1: Create src/components/PeopleSection.tsx** - `3afa26c` (feat)

**Plan metadata:** (docs commit follows)

## Files Created/Modified
- `src/components/PeopleSection.tsx` - Controlled participant add/remove UI with pill display and inline error

## Decisions Made
- **Ternary over `&&` for conditional JSX:** The ESLint rule `react/jsx-no-leaked-render` flags `{string && <JSX/>}` because an empty string would render `0` (or in this case nothing, but the lint rule still flags it). Using `{error ? <p>...</p> : null}` and `{people.length > 0 ? <div>...</div> : null}` satisfies the rule cleanly.
- **`import type` in separate import group:** The `import/order` rule with `"newlines-between": "always"` requires a blank line before the `type` group. Placing `import type { Person }` below `import { addPerson, deletePerson }` with a blank line between them satisfies the rule.
- **JSX props alphabetically sorted with callbacks last:** The `react/jsx-sort-props` warn rule requires `reservedFirst`, `callbacksLast`, `shorthandFirst`. Props on all elements were ordered accordingly (e.g., `aria-label`, `className`, `disabled`, `type` before `onClick`).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed import/order and react/jsx-no-leaked-render lint errors**
- **Found during:** Task 1 — verification (pnpm lint)
- **Issue:** Initial file had `@/actions/person` and `import type { Person }` in the same import block (no blank line between them), and used `{condition && <JSX/>}` patterns that trigger `react/jsx-no-leaked-render`
- **Fix:** Added blank line between value imports and type imports; changed conditional renders to ternary `{condition ? <JSX /> : null}` pattern; sorted JSX props alphabetically with callbacks last
- **Files modified:** `src/components/PeopleSection.tsx`
- **Verification:** `pnpm eslint src/components/PeopleSection.tsx` — zero errors
- **Committed in:** `3afa26c` (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (Rule 1 — bug/style fix required for lint compliance)
**Impact on plan:** Lint fixes are cosmetic — behavior is identical to the plan specification. No scope creep.

## Issues Encountered
- Pre-existing lint errors in `bill.ts`, `item.ts`, `page.tsx`, `database.types.ts`, `index.ts`, and `calculations.ts` caused `pnpm lint` to exit 1 even after my file was clean. Verified my file in isolation with `pnpm eslint src/components/PeopleSection.tsx` — zero errors. Pre-existing errors are out of scope and deferred.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- `src/components/PeopleSection.tsx` is complete and fully typed — Plan 03 can import and wire it into the edit page immediately
- Props interface: `{ billId: string; people: Person[]; onAdd: (person: Person) => void; onRemove: (personId: string) => void }`
- Parent must own `people: Person[]` state (fetch via `getPeopleByBillId` on mount, update via callbacks)
- The component does NOT call `getPeopleByBillId` itself — parent owns the fetch

## Self-Check: PASSED

- FOUND: `src/components/PeopleSection.tsx`
- FOUND: `.planning/phases/04-people-and-assignments/04-02-SUMMARY.md`
- FOUND: commit `3afa26c`

---
*Phase: 04-people-and-assignments*
*Completed: 2026-03-01*
