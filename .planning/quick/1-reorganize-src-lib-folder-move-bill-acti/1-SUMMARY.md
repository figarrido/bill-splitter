---
phase: quick
plan: 1
subsystem: src-organization
tags: [refactor, file-organization, imports]
dependency_graph:
  requires: []
  provides: [src/actions/bill-actions.ts, src/utils/calculations.ts]
  affects: [src/app/page.tsx, src/app/bills/[share_token]/edit/page.tsx]
tech_stack:
  added: []
  patterns: [actions-directory-for-server-actions, utils-directory-for-pure-functions]
key_files:
  created:
    - src/actions/bill-actions.ts
    - src/utils/calculations.ts
    - src/utils/calculations.test.ts
  modified:
    - src/app/page.tsx
    - src/app/bills/[share_token]/edit/page.tsx
  deleted:
    - src/lib/bill-actions.ts
    - src/lib/calculations.ts
    - src/lib/calculations.test.ts
decisions:
  - "src/lib/ reserved for external-tool wrappers only (supabase.ts, utils.ts)"
  - "Server actions go to src/actions/, pure utility functions to src/utils/"
metrics:
  duration: ~2 min
  completed: 2026-02-28
---

# Quick Task 1: Reorganize src/lib/ — Move bill-actions and calculations to purpose-named directories

**One-liner:** Separated src/lib/ concerns into src/actions/ (server actions) and src/utils/ (pure functions), leaving only external-tool wrappers in src/lib/.

## What Was Done

Reorganized the src/lib/ directory by separating three different concerns into purpose-named directories:

- **src/actions/**: Server actions that call Supabase (bill-actions.ts)
- **src/utils/**: Pure calculation and formatting functions (calculations.ts + test)
- **src/lib/**: External-tool wrappers only — supabase.ts and utils.ts (shadcn cn)

All import paths in consumer files were updated. The build compiles cleanly and all 18 tests pass.

## Tasks Completed

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Move bill-actions.ts and calculations to new dirs | 49818e0 | src/actions/bill-actions.ts, src/utils/calculations.ts, src/utils/calculations.test.ts |
| 2 | Update import paths in consuming pages and verify build | 9ad9946 | src/app/page.tsx, src/app/bills/[share_token]/edit/page.tsx |

## Decisions Made

- **src/lib/ for external tools only:** supabase client and shadcn cn utility stay in lib; everything else moves out
- **src/actions/ for server actions:** Files with `'use server'` directive that interact with Supabase
- **src/utils/ for pure functions:** Calculation and formatting functions with no side effects or external dependencies

## Deviations from Plan

None — plan executed exactly as written.

## Verification

- `src/lib/` contains exactly: supabase.ts, utils.ts
- `src/actions/` contains: bill-actions.ts
- `src/utils/` contains: calculations.ts, calculations.test.ts
- All 18 tests pass (`pnpm vitest run src/utils/calculations.test.ts`)
- Build succeeds with no TypeScript errors (`pnpm build`)
- No stale `@/lib/bill-actions` or `@/lib/calculations` imports remain anywhere in src/

## Self-Check: PASSED

- [x] src/actions/bill-actions.ts exists
- [x] src/utils/calculations.ts exists
- [x] src/utils/calculations.test.ts exists
- [x] src/lib/bill-actions.ts deleted
- [x] src/lib/calculations.ts deleted
- [x] src/lib/calculations.test.ts deleted
- [x] Commit 49818e0 exists (Task 1)
- [x] Commit 9ad9946 exists (Task 2)
- [x] 18 tests pass
- [x] Build exits 0
