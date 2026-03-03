---
phase: 05-bill-summary
plan: "02"
subsystem: ui
tags: [nextjs, react, tailwind, next-link, client-component]

# Dependency graph
requires:
  - phase: 05-bill-summary
    provides: CopyButton component, /bills/[share_token] summary route
  - phase: 04-people-and-assignments
    provides: edit page at /bills/[share_token]/edit, hasUnassignedItems state

provides:
  - Edit page wired with View Summary link navigating to /bills/[share_token]
  - Edit page wired with CopyButton for clipboard sharing of summary URL
  - Contextual warning near View Summary link when items are unassigned

affects: [06-home-page, any future navigation or sharing improvements]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Link from next/link used for client-side navigation within 'use client' component
    - CopyButton rendered from edit page — share functionality available from both summary and edit contexts

key-files:
  created: []
  modified:
    - src/app/bills/[share_token]/edit/page.tsx

key-decisions:
  - "View Summary link placed between the bill name block and the tip field — visible but non-intrusive in the existing header structure"
  - "hasUnassignedItems ternary used for inline warning near link — consistent with existing banner and ternary-over-&& convention"

patterns-established:
  - "Import order: next/link before next/navigation (alphabetical within external group)"
  - "CopyButton reused from edit page — same component works on both summary and edit routes"

requirements-completed: [SUMM-02]

# Metrics
duration: 2min
completed: 2026-03-02
---

# Phase 5 Plan 2: Edit Page Navigation Wiring Summary

**Edit page header augmented with View Summary Next.js Link and CopyButton so users can jump to or share the summary directly from the bill editing flow**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-02T01:47:12Z
- **Completed:** 2026-03-02T01:49:06Z
- **Tasks:** 1
- **Files modified:** 1 modified, 0 created

## Accomplishments

- Added `import Link from 'next/link'` and `import CopyButton from '@/components/CopyButton'` to the edit page import block following `import/order` rules
- Rendered a "View Summary" `<Link>` pointing to `/bills/${share_token}` in the header area below the bill name
- Rendered `<CopyButton shareToken={share_token} />` alongside the link for one-click URL copying
- Added inline ternary warning `Some items unassigned` (orange, `text-xs`) adjacent to the link when `hasUnassignedItems` is true
- TypeScript passes with zero errors; no new lint errors introduced by this plan's changes

## Task Commits

Each task was committed atomically:

1. **Task 1: Add View Summary link and CopyButton to edit page** - `e8e6665` (feat)

## Files Created/Modified

- `src/app/bills/[share_token]/edit/page.tsx` - Added Link and CopyButton imports; added View Summary link, contextual unassigned warning, and CopyButton in header flex row between name block and tip field

## Decisions Made

- View Summary link and CopyButton placed in a flex row between the bill name section and the tip field — visible without disrupting the header's existing layout
- Ternary `{hasUnassignedItems ? <span>...</span> : null}` used for conditional warning — follows the `ternary-over-&&` rule established in Phase 4
- `import Link from 'next/link'` placed before `import { notFound, useRouter } from 'next/navigation'` (alphabetical: `link` < `navigation` within the `next/*` external group)

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

Pre-existing lint errors exist in `src/app/bills/[share_token]/edit/page.tsx` (two `jsx-a11y` violations on the `<h1 onClick>` for bill name editing). These were present before this plan and are out of scope per scope boundary rules. No new errors were introduced.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Navigation loop is now complete: users can edit a bill and jump directly to the summary, or copy the summary URL for sharing
- Phase 5 Plan 3 (human verification checkpoint) can proceed to verify the end-to-end flow in a browser
- No blockers for Phase 6 (Home Page)

## Self-Check: PASSED

- FOUND: `src/app/bills/[share_token]/edit/page.tsx` (modified)
- FOUND: `.planning/phases/05-bill-summary/05-02-SUMMARY.md` (created)
- FOUND commit: `e8e6665` (feat: add View Summary link and CopyButton)
- Verified: `import CopyButton` at line 15, `View Summary` link at line 228, `CopyButton shareToken={share_token}` at line 233

---
*Phase: 05-bill-summary*
*Completed: 2026-03-02*
