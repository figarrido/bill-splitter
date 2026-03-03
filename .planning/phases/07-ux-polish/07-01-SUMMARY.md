---
phase: 07-ux-polish
plan: "01"
subsystem: ui
tags: [next.js, navigation, link, ux]

# Dependency graph
requires:
  - phase: 05-bill-summary
    provides: summary page with Edit bill nav link
  - phase: 06-home-page
    provides: home page at /
provides:
  - Home link on edit page nav row (href="/")
  - Home link on summary page nav row (href="/")
affects: []

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Nav link style: text-sm text-zinc-500 hover:text-zinc-700 applied consistently to all navigation links"
    - "Home link placed as first nav item in existing flex gap-2 rows — no new layout elements needed"

key-files:
  created: []
  modified:
    - src/app/bills/[share_token]/edit/page.tsx
    - src/app/bills/[share_token]/page.tsx

key-decisions:
  - "Home link placed as FIRST child in nav row — consistent visual hierarchy (navigation order: Home > contextual > action)"
  - "No new imports required — Link already imported in both files"
  - "Server Component constraint honored in page.tsx — <Link href=\"/\"> used only, no useRouter"

patterns-established:
  - "Home link first in nav row: all internal nav rows begin with Home link when screen is not root page"

requirements-completed: []

# Metrics
duration: 2min
completed: 2026-03-02
---

# Phase 7 Plan 01: Home Navigation Links Summary

**"Home" link added to edit and summary page nav rows using Next.js Link, eliminating navigation dead-ends identified in the v1.0 milestone audit**

## Performance

- **Duration:** ~2 min
- **Started:** 2026-03-02T23:00:20Z
- **Completed:** 2026-03-02T23:02:10Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments
- Edit page (`/bills/[share_token]/edit`) now shows a Home link as the first item in the nav row alongside View Summary and CopyButton
- Summary page (`/bills/[share_token]`) now shows a Home link as the first item in the nav row alongside Edit bill and CopyButton
- Both links use the identical `text-sm text-zinc-500 hover:text-zinc-700` class matching existing nav links
- `pnpm build` exits 0 with both changes applied

## Task Commits

Each task was committed atomically:

1. **Task 1: Add Home link to edit page nav row** - `5ec6bb9` (feat)
2. **Task 2: Add Home link to summary page nav row** - `92ae97b` (feat)

**Plan metadata:** (docs commit follows)

## Files Created/Modified
- `src/app/bills/[share_token]/edit/page.tsx` - Added Home link as first child in the "View Summary link + CopyButton" div
- `src/app/bills/[share_token]/page.tsx` - Added Home link as first child in the "Edit bill + CopyButton" flex row

## Decisions Made
- Home link placed as FIRST child in nav row — natural navigation hierarchy: global (Home) before contextual (View Summary / Edit bill)
- No new imports required — `Link` was already imported in both files
- Server Component constraint in `page.tsx` honored — used `<Link href="/">` only, no hooks

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

Lint reports 62 pre-existing errors (confirmed by running lint on the prior commit before any changes). None introduced by this plan. Pre-existing lint issues are out of scope per deviation rules (scope boundary).

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Home navigation dead-ends resolved — users can always return to home from both key pages
- Plan 07-02 (Enter key handler) can proceed independently

## Self-Check: PASSED

- edit/page.tsx: EXISTS
- summary page.tsx: EXISTS
- 07-01-SUMMARY.md: EXISTS
- Commit 5ec6bb9 (Task 1): FOUND
- Commit 92ae97b (Task 2): FOUND

---
*Phase: 07-ux-polish*
*Completed: 2026-03-02*
