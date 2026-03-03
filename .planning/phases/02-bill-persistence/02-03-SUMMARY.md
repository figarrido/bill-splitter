---
phase: 02-bill-persistence
plan: "03"
subsystem: ui
tags: [next.js, react, client-component, forms, routing]

# Dependency graph
requires:
  - phase: 02-bill-persistence
    provides: "createBill server action returning ActionResult<Bill> with share_token"
provides:
  - "Root route / renders create-bill form with name input and Create Bill button"
  - "Empty name validation with inline error message"
  - "Redirect to /bills/[share_token]/edit on successful bill creation"
affects: [pages, routing]

# Tech tracking
tech-stack:
  added: []
  patterns: [client-component, useRouter-redirect, controlled-input, inline-validation]

key-files:
  created: []
  modified:
    - src/app/page.tsx

key-decisions:
  - "Client Component ('use client') required for React state (name, error, loading)"
  - "noValidate on form prevents browser native validation — we handle it manually"
  - "name.trim() used on submit to reject whitespace-only input"
  - "Loading state disables both input and button to prevent double-submit"

requirements-completed: [BILL-01, CURR-01]

# Metrics
duration: 1min
completed: 2026-02-27
---

# Phase 2 Plan 03: Bill Persistence — Home Page (Create Bill Form) Summary

**Minimal create-bill entry point at / with a name input, inline empty validation, loading state, and redirect to /bills/[share_token]/edit on success**

## Performance

- **Duration:** ~1 min
- **Started:** 2026-02-27T20:36:24Z
- **Completed:** 2026-02-27T20:37:30Z
- **Tasks:** 1
- **Files modified:** 1

## Accomplishments

- Replaced the Next.js boilerplate `src/app/page.tsx` with a functional create-bill form
- Client Component with `useState` for controlled input, error message, and loading state
- `handleSubmit` validates non-empty name, calls `createBill`, redirects on success using `useRouter`
- Empty submission shows inline `"Bill name is required"` error without any network call
- Button shows `"Creating…"` while the server action is in-flight; both input and button are disabled
- Tailwind zinc palette: neutral card on zinc-50 background, zinc-900 button, red-600 error text
- TypeScript compiles cleanly (`pnpm tsc --noEmit` zero errors); all 19 tests still pass

## Task Commits

Each task was committed atomically:

1. **Task 1: Replace home page with create-bill form** - `be665e7` (feat)

**Plan metadata:** (docs commit to follow)

## Files Created/Modified

- `src/app/page.tsx` - Replaced Next.js boilerplate; 63 lines; Client Component with form, validation, loading state, and redirect

## Decisions Made

- Used `'use client'` directive because the page needs React state for the controlled input, error display, and loading toggle
- Added `noValidate` to the `<form>` element so browser native validation (e.g. "Please fill in this field") does not interfere with our custom inline error rendering
- Applied `name.trim()` before validating emptiness (consistent with `updateBillName` in bill-actions.ts) to reject whitespace-only strings
- Disabled the input as well as the button during loading to prevent the user from modifying the name while the server action is running

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required for this page. Live testing (Supabase DB operations) requires `supabase start` per the dev workflow.

## Next Phase Readiness

- Home page at `/` is functional; users can create a new bill from the root route
- The edit page at `/bills/[share_token]/edit` is the next target (02-04 and beyond)
- No circular dependencies or import issues

---
*Phase: 02-bill-persistence*
*Completed: 2026-02-27*

## Self-Check: PASSED

- FOUND: src/app/page.tsx
- FOUND: commit be665e7
- FOUND: 02-03-SUMMARY.md
