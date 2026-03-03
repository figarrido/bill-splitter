---
phase: 02-bill-persistence
plan: "04"
subsystem: ui
tags: [next.js, react, client-component, inline-edit, supabase, routing]

# Dependency graph
requires:
  - phase: 02-bill-persistence
    provides: "getBillByShareToken, updateBillName, updateBillTip, deleteBill server actions in src/lib/bill-actions.ts"
  - phase: 01-calculation-foundation
    provides: "ActionResult type and Bill type in src/types/index.ts"
provides:
  - "Bill edit page at /bills/[share_token]/edit — Client Component with loading, name edit, tip field, and delete"
  - "not-found.tsx for invalid share_token with link back to /"
affects: [pages, routing, 03-items, 04-people]

# Tech tracking
tech-stack:
  added: []
  patterns: [client-component, useEffect-fetch, inline-edit-toggle, notFound-on-error, kebab-menu-inline-confirm]

key-files:
  created:
    - src/app/bills/[share_token]/edit/page.tsx
    - src/app/bills/[share_token]/edit/not-found.tsx
  modified: []

key-decisions:
  - "Client Component ('use client') required: useEffect fetch, useState for inline edit and tip, useRouter for delete redirect"
  - "notFound() called inside useEffect when getBillByShareToken returns !result.ok — renders nearest not-found boundary"
  - "Inline name edit: h1 click enters edit mode; blur/Enter saves; Escape reverts to original without API call"
  - "Tip blur-saves with Math.round() to snap float inputs (e.g. typing 10.5 in a number field) to integer before DB call"
  - "Delete uses inline confirm inside the dropdown instead of a modal — keeps interaction minimal per CONTEXT.md"
  - "No placeholder sections for future phases — shell stays minimal per locked CONTEXT.md decision"

requirements-completed: [BILL-03, BILL-04, TIP-01, CURR-01]

# Metrics
duration: 2min
completed: 2026-02-27
---

# Phase 2 Plan 04: Bill Persistence — Bill Edit Page Summary

**Client Component bill edit page at /bills/[share_token]/edit with inline name editing, integer tip percentage field (blur-save), and a kebab menu delete with inline confirmation — the main workspace shell ready for Phase 3 items and Phase 4 people sections**

## Performance

- **Duration:** ~2 min
- **Started:** 2026-02-27T20:36:37Z
- **Completed:** 2026-02-27T20:38:10Z
- **Tasks:** 1
- **Files modified:** 2

## Accomplishments

- Created `src/app/bills/[share_token]/edit/page.tsx` as a Client Component (282 lines)
- On-mount `useEffect` calls `getBillByShareToken(params.share_token)`; calls `notFound()` if !result.ok
- Loading spinner (`<p>Loading...</p>`) shown while fetch is in-flight
- Inline name editing: clicking `<h1>` switches to `<input>` with current value pre-filled; Enter/blur saves via `updateBillName`; Escape reverts without API call; error shown inline below heading
- Tip field: `<input type="number" min=0 max=100 step=1>` pre-filled with `bill.tip_percentage`; blur triggers `updateBillTip`; integer-only enforced via `step=1` and `Math.round()` before DB call
- Kebab menu (⋮) in top-right; clicking "Delete bill" shows inline confirmation with Cancel + red Delete buttons
- On confirmed delete: `deleteBill(bill.bill_id)` → `router.push('/')` on success; error displayed inline on failure
- Created `src/app/bills/[share_token]/edit/not-found.tsx` with "Bill not found" message and "Go home" link
- TypeScript compiles cleanly; all 19 tests still pass

## Task Commits

Each task was committed atomically:

1. **Task 1: Create bill edit page with inline name, tip field, and delete** - `d4a63ae` (feat)

**Plan metadata:** (docs commit to follow)

## Files Created/Modified

- `src/app/bills/[share_token]/edit/page.tsx` - 282-line Client Component: fetch on mount, inline name edit, tip blur-save, kebab delete
- `src/app/bills/[share_token]/edit/not-found.tsx` - 20-line not-found boundary for invalid share_tokens

## Decisions Made

- Used `'use client'` directive — the page needs useEffect, useState, and useRouter which are client-only APIs
- Called `notFound()` inside the useEffect when getBillByShareToken returns !result.ok — this renders Next.js's nearest not-found boundary (the new not-found.tsx file)
- Inline edit stores both `nameValue` (mutable) and `originalName` (snapshot at load or last save) so Escape can revert cleanly without a re-fetch
- Applied `Math.round()` on tipValue before the `Number.isInteger` check in `saveTip()` — handles edge cases where a browser number input produces a float due to direct typing
- Used inline confirmation inside the dropdown (not a modal/dialog) per CONTEXT.md's "Claude's discretion" on confirmation step behavior — keeps the interaction lightweight
- No placeholder comments or empty section divs for future phases — keeping the shell minimal per locked CONTEXT.md decision

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None for this page's code. Live testing requires:
- `supabase start` for the local Supabase DB
- `pnpm dev` to run the Next.js dev server
- Create a bill from `/` to get a share_token, then visit `/bills/[share_token]/edit`

## Next Phase Readiness

- Edit page shell at `/bills/[share_token]/edit` is functional and ready
- Phase 3 (items) and Phase 4 (people/assignments) will append their sections below the header area
- `bill_id` is available from local state for all child operations
- No blockers

---
*Phase: 02-bill-persistence*
*Completed: 2026-02-27*

## Self-Check: PASSED

- FOUND: src/app/bills/[share_token]/edit/page.tsx
- FOUND: src/app/bills/[share_token]/edit/not-found.tsx
- FOUND: commit d4a63ae
