---
phase: quick-2
plan: 2
type: execute
wave: 1
depends_on: []
files_modified:
  - src/actions/bill.ts
  - src/actions/bill-actions.ts
  - src/app/page.tsx
  - src/app/bills/[share_token]/edit/page.tsx
autonomous: true
requirements: []
must_haves:
  truths:
    - "src/actions/bill.ts exists with all original exports"
    - "src/actions/bill-actions.ts no longer exists"
    - "All imports referencing @/actions/bill-actions are updated to @/actions/bill"
    - "pnpm build succeeds with no TypeScript errors"
  artifacts:
    - path: "src/actions/bill.ts"
      provides: "Renamed bill actions module"
  key_links:
    - from: "src/app/page.tsx"
      to: "src/actions/bill.ts"
      via: "import { createBill }"
      pattern: "from '@/actions/bill'"
    - from: "src/app/bills/[share_token]/edit/page.tsx"
      to: "src/actions/bill.ts"
      via: "named imports"
      pattern: "from '@/actions/bill'"
---

<objective>
Rename src/actions/bill-actions.ts to src/actions/bill.ts, removing the redundant -actions suffix, and update all import sites.

Purpose: Consistent file naming — the actions/ directory already communicates the module type; the -actions suffix is noise.
Output: src/actions/bill.ts with identical exports, zero broken imports, clean build.
</objective>

<execution_context>
@/Users/fgarridob/.claude/get-shit-done/workflows/execute-plan.md
@/Users/fgarridob/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
</context>

<tasks>

<task type="auto">
  <name>Task 1: Rename file and update all imports</name>
  <files>
    src/actions/bill.ts
    src/actions/bill-actions.ts
    src/app/page.tsx
    src/app/bills/[share_token]/edit/page.tsx
  </files>
  <action>
    1. Use `git mv src/actions/bill-actions.ts src/actions/bill.ts` so git tracks the rename (preserves history).
    2. Update import in src/app/page.tsx: change `'@/actions/bill-actions'` to `'@/actions/bill'`.
    3. Update import in src/app/bills/[share_token]/edit/page.tsx: change `'@/actions/bill-actions'` to `'@/actions/bill'`.
    4. No changes to the file contents of bill.ts — only the filename changes.
  </action>
  <verify>
    <automated>cd /Users/fgarridob/projects/bill-splitter && pnpm build 2>&1 | tail -5</automated>
  </verify>
  <done>
    src/actions/bill.ts exists, src/actions/bill-actions.ts is gone, both import sites reference @/actions/bill, pnpm build exits 0.
  </done>
</task>

</tasks>

<verification>
Confirm no remaining references to bill-actions anywhere in src/:
  grep -r "bill-actions" /Users/fgarridob/projects/bill-splitter/src
  (must return no output)

Confirm build passes:
  pnpm build exits 0 with no TypeScript errors.
</verification>

<success_criteria>
- src/actions/bill.ts exists with all original exports intact
- src/actions/bill-actions.ts does not exist
- grep for "bill-actions" in src/ returns no results
- pnpm build succeeds
</success_criteria>

<output>
After completion, create `.planning/quick/2-rename-src-actions-bill-actions-ts-to-sr/2-SUMMARY.md` with what was done, files changed, and commit hash.
</output>
