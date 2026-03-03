---
phase: 03-item-entry
plan: "03"
subsystem: ui
tags: [react, nextjs, tailwind, lucide-react, client-component]

# Dependency graph
requires:
  - phase: 03-item-entry/03-01
    provides: quantity column on items table and Item type with quantity field
  - phase: 03-item-entry/03-02
    provides: addItem, updateItem, deleteItem, getItemsByBillId server actions
  - phase: 02-bill-persistence/02-04
    provides: bill edit page (src/app/bills/[share_token]/edit/page.tsx) with bill.bill_id and tipValue
provides:
  - src/components/ItemList.tsx - full item entry UI with CRUD, keyboard flow, dedup, sticky footer
  - Bill edit page now renders ItemList below the header section

affects: [04-person-assignment, 05-split-summary, 06-polish]

# Tech tracking
tech-stack:
  added: [lucide-react (Minus, Plus, Trash2 icons)]
  patterns:
    - Client component with useRef<Map<string, HTMLTableRowElement>> for row scrolling
    - Uncontrolled inputs (defaultValue + onBlur) for existing item rows to avoid per-field state
    - Computed footer values derived from items state (no extra state for subtotal/tip/total)
    - setSubmitting guard preventing double-submit on rapid Enter presses
    - Inline deduplication: same name (case-insensitive+trimmed) + same price increments quantity + flashes row

key-files:
  created:
    - src/components/ItemList.tsx
  modified:
    - src/app/bills/[share_token]/edit/page.tsx

key-decisions:
  - "uncontrolled inputs (defaultValue + onBlur) for existing item rows — avoids per-field useState per row"
  - "submitting guard set before async call, cleared in finally — prevents race on rapid double-Enter"
  - "tipValue (local state) passed as prop to ItemList — footer reflects in-progress tip before blur-save"
  - "pb-24 on main content wrapper — prevents sticky footer from obscuring last item row"
  - "react/jsx-sort-props warnings left as-is — rule is warn not error; pre-existing pattern in codebase"

patterns-established:
  - "src/components/ directory created as home for reusable client UI components"
  - "Lucide icons imported from lucide-react with explicit size prop (size={12}, size={14})"
  - "Sticky footer pattern: fixed bottom-0 left-0 right-0 with max-w-2xl centering"

requirements-completed: [ITEM-01, ITEM-02, ITEM-03, ITEM-04, ITEM-05, ITEM-06, ITEM-07, ITEM-08, TIP-02]

# Metrics
duration: 3min
completed: 2026-02-28
---

# Phase 03 Plan 03: Build ItemList Component Summary

**React client component with full item CRUD, Tab/Enter keyboard flow, dedup-with-flash, and sticky footer wired into the bill edit page**

## Performance

- **Duration:** ~3 min
- **Started:** 2026-02-28T23:24:49Z
- **Completed:** 2026-02-28T23:28:20Z
- **Tasks:** 2
- **Files modified:** 2 (1 created, 1 modified)

## Accomplishments

- Created `src/components/ItemList.tsx` satisfying all 9 requirements (ITEM-01 through ITEM-08 and TIP-02)
- Add-item row: Tab moves name to price (DOM order), Enter submits item and opens fresh empty name input with focus
- Deduplication: same name (case-insensitive+trimmed) + same price increments quantity, scrolls row into view, flashes yellow for 1 second
- Each existing item row: always-editable name, price, quantity inputs using uncontrolled pattern (defaultValue + onBlur)
- Quantity +/- buttons: increment/decrement; pressing minus at quantity 1 deletes the row
- Trash icon deletes item immediately with no confirmation
- Sticky footer: hidden when items.length === 0, shows Subtotal/Tip(N%)/Total in formatCurrency, updates instantly as state changes
- Wired ItemList into bill edit page passing bill.bill_id and tipValue (local state for real-time footer sync)

## Task Commits

Each task was committed atomically:

1. **Task 1: Create ItemList component with full item entry UX** - `6d9e7e5` (feat)
2. **Task 2: Wire ItemList into the bill edit page** - `81afc94` (feat)

## Files Created/Modified

- `src/components/ItemList.tsx` - Full item list UI with all CRUD, keyboard flow, dedup, sticky footer (323 lines)
- `src/app/bills/[share_token]/edit/page.tsx` - Added ItemList import, rendered ItemList below header, pb-24 on wrapper

## Decisions Made

- **Uncontrolled inputs for existing rows:** Used `defaultValue` + `onBlur` instead of controlled state to avoid needing `useState` per field per row — simpler, fewer re-renders
- **submitting guard:** Set `submitting(true)` before async call, cleared in `finally` — prevents double-submit on rapid double-Enter (PITFALL 6 from research)
- **tipValue as prop:** Pass `tipValue` (local state in edit page) rather than `bill.tip_percentage` — footer reflects the currently-typed tip percentage before blur-save, keeping footer in sync with the tip input
- **pb-24 on wrapper:** Added to main content container to prevent sticky footer from obscuring the add-item row (PITFALL 4 from research)
- **JSX prop warnings:** The `react/jsx-sort-props` rule is configured as `warn` not `error` — warnings in new file are consistent with pre-existing warnings across the codebase; not fixed to avoid scope creep

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed import ordering to match ESLint import/order rule**
- **Found during:** Task 1 (initial lint run)
- **Issue:** Import group ordering violated `import/order` rule — `lucide-react` and `react` needed alphabetical order within external group; `@/` imports needed single group without internal separators; type imports needed `inline-type-imports` style
- **Fix:** Reordered imports: external group (`lucide-react`, `react`) alphabetically, then one blank line, then internal group (`@/actions/item`, `@/types/index`, `@/utils/calculations`) alphabetically using inline `type` keyword
- **Files modified:** src/components/ItemList.tsx
- **Verification:** `pnpm eslint src/components/ItemList.tsx` shows 0 errors (9 warnings for jsx-sort-props which is warn-level)
- **Committed in:** 6d9e7e5 (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (Rule 1 - import ordering)
**Impact on plan:** Minimal — only import formatting, no logic changes. No scope creep.

## Issues Encountered

- The `pnpm lint` global run shows 110 pre-existing errors across `src/actions/bill.ts`, `src/actions/item.ts`, `src/types/database.types.ts`, `src/types/index.ts`, `src/utils/calculations.ts`, and `src/app/bills/[share_token]/edit/page.tsx`. These are out of scope for this plan — logged in deferred items per deviation rules. The new `ItemList.tsx` is lint-clean (0 errors, 9 warnings) and the edit page changes did not introduce new errors.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- ItemList is complete and all item requirements satisfied
- Phase 4 (Person Assignment) will need to add assignee selection UI to each item row in ItemList
- The `ItemWithAssignees` type and `assignee_ids` field are already defined in `src/types/index.ts`
- The sticky footer will need Phase 4's person data to show per-person split amounts

## Self-Check: PASSED

- FOUND: src/components/ItemList.tsx
- FOUND: .planning/phases/03-item-entry/03-03-SUMMARY.md
- FOUND commit 6d9e7e5: feat(03-03): create ItemList component with full item entry UX
- FOUND commit 81afc94: feat(03-03): wire ItemList into the bill edit page

---
*Phase: 03-item-entry*
*Completed: 2026-02-28*
