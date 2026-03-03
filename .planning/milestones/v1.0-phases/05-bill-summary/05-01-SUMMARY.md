---
phase: 05-bill-summary
plan: "01"
subsystem: ui
tags: [nextjs, react, server-component, tailwind, lucide-react, clipboard]

# Dependency graph
requires:
  - phase: 04-people-and-assignments
    provides: getPeopleByBillId, getItemsWithAssigneesByBillId, setAssignees, PeopleSection
  - phase: 01-calculation-foundation
    provides: calculatePersonSubtotals, calculateTipShares, formatCurrency
  - phase: 02-bill-persistence
    provides: getBillByShareToken, share_token URL routing pattern

provides:
  - Read-only summary page at /bills/[share_token] (async Server Component)
  - Per-person breakdown: subtotal, tip share, total
  - CopyButton client component for clipboard share link
  - not-found.tsx 404 boundary for invalid share tokens

affects: [06-home-page, any future sharing or export features]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Async Server Component fetching data then computing synchronously before render
    - Client island (CopyButton) embedded in Server Component for clipboard interaction
    - notFound() called on !result.ok for clean 404 boundary integration
    - Promise.all for parallel data fetching (people + items)
    - Template literal URL construction in client component (window.location.origin)

key-files:
  created:
    - src/app/bills/[share_token]/page.tsx
    - src/app/bills/[share_token]/not-found.tsx
    - src/components/CopyButton.tsx
  modified: []

key-decisions:
  - "Server Component for summary page — all calculations run server-side, no client state needed"
  - "CopyButton builds URL from window.location.origin + /bills/ + shareToken — not window.location.href — to always produce summary URL regardless of current path"
  - "quantity field used directly (no ?? 1 fallback) — DB column is non-null with default 1, fallback would be flagged by no-unnecessary-condition lint rule"
  - "notFound() called on any failed ActionResult — consistent with edit page pattern, triggers nearest not-found.tsx boundary"

patterns-established:
  - "jsx-sort-props: reservedFirst (key), then alphabetical, callbacks last (onClick) — enforced by lint"
  - "import/order: external, then internal alphabetically within group, newlines-between always"

requirements-completed: [SUMM-01, SUMM-02, SUMM-03]

# Metrics
duration: 5min
completed: 2026-03-02
---

# Phase 5 Plan 1: Bill Summary Page Summary

**Read-only bill summary page at /bills/[share_token] with server-side per-person subtotal/tip-share/total breakdown and clipboard CopyButton client island**

## Performance

- **Duration:** 5 min
- **Started:** 2026-03-02T01:38:06Z
- **Completed:** 2026-03-02T01:43:56Z
- **Tasks:** 3
- **Files modified:** 3 created, 0 modified

## Accomplishments

- Async Server Component fetches bill, people, and items in parallel, runs all calculations server-side, and renders per-person cards with Subtotal, Tip share, and Total rows
- CopyButton `'use client'` component copies `window.location.origin + /bills/ + shareToken` to clipboard with 2s icon-toggle feedback (Copy -> Check)
- not-found.tsx 404 boundary at the `[share_token]` segment level handles invalid tokens cleanly
- Orange warning banner renders conditionally when `hasUnassignedItems` is true
- All 3 new files lint-clean with zero TypeScript errors

## Task Commits

Each task was committed atomically:

1. **Task 1: Create CopyButton client component** - `bfdef45` (feat)
2. **Task 2: Create summary page and not-found boundary** - `1caba9a` (feat)
3. **Task 3: Lint and build verification** - `1199509` (fix)

## Files Created/Modified

- `src/components/CopyButton.tsx` - `'use client'` component; clipboard copy with Copy/Check icon toggle feedback
- `src/app/bills/[share_token]/page.tsx` - Async Server Component; fetches + calculates + renders per-person summary
- `src/app/bills/[share_token]/not-found.tsx` - 404 boundary for invalid share tokens at summary route segment

## Decisions Made

- Server Component for summary page — all calculations run server-side, no client state needed except for the clipboard interaction
- CopyButton builds URL from `window.location.origin + '/bills/' + shareToken` (not `window.location.href`) to ensure correct URL regardless of current path
- `quantity` field used directly without `?? 1` fallback — DB column is non-null with default 1, so the fallback triggers `no-unnecessary-condition` lint error
- `notFound()` called on any failed `ActionResult` — mirrors the pattern in the edit page, triggers the nearest `not-found.tsx` boundary

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed import order in page.tsx**
- **Found during:** Task 3 (Lint and build verification)
- **Issue:** `@/components/CopyButton` import placed before `@/actions/person` — violated `import/order` alphabetize rule within the internal group
- **Fix:** Reordered internal imports alphabetically: `@/actions/bill`, `@/actions/person`, `@/components/CopyButton`, `@/utils/calculations`
- **Files modified:** `src/app/bills/[share_token]/page.tsx`
- **Verification:** `pnpm lint` reports no errors for page.tsx
- **Committed in:** `1199509` (Task 3 fix commit)

**2. [Rule 1 - Bug] Removed unnecessary `?? 1` quantity fallback**
- **Found during:** Task 3 (Lint and build verification)
- **Issue:** `i.quantity ?? 1` flagged by `@typescript-eslint/no-unnecessary-condition` — DB quantity column is `integer not null default 1`, so it is never null
- **Fix:** Changed to `i.price_cents * i.quantity` directly
- **Files modified:** `src/app/bills/[share_token]/page.tsx`
- **Verification:** `pnpm tsc --noEmit` passes, lint clean
- **Committed in:** `1199509` (Task 3 fix commit)

**3. [Rule 1 - Bug] Fixed JSX prop ordering and template literal in CopyButton and not-found**
- **Found during:** Task 3 (Lint and build verification)
- **Issue:** String concatenation in CopyButton flagged by `prefer-template`; prop order (`onClick` before `type`, `href` before `className`) violated `react/jsx-sort-props` rules
- **Fix:** Used template literal; moved `type` before `onClick` (callbacks last), `className` before `href` (alphabetical)
- **Files modified:** `src/components/CopyButton.tsx`, `src/app/bills/[share_token]/not-found.tsx`
- **Verification:** `pnpm lint` reports no errors/warnings in new files
- **Committed in:** `1199509` (Task 3 fix commit)

---

**Total deviations:** 3 auto-fixed (all Rule 1 - lint/code style bugs)
**Impact on plan:** All fixes were lint correctness issues caught during Task 3 verification. No scope creep.

## Issues Encountered

Pre-existing lint errors exist in `src/actions/bill.ts`, `src/actions/item.ts`, `src/app/bills/[share_token]/edit/page.tsx`, `src/types/database.types.ts`, and other files. These are out of scope for this plan (not caused by current changes) and documented per scope boundary rules.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Summary page is fully functional at `/bills/[share_token]` — anyone with the share link can view per-person breakdowns
- CopyButton enables share link distribution from the summary page
- Phase 6 (Home Page) can add navigation to bills using the existing share_token URL pattern
- Pre-existing lint errors in other files should be addressed in a cleanup task before production
