---
phase: quick
plan: 1
type: execute
wave: 1
depends_on: []
files_modified:
  - src/actions/bill-actions.ts
  - src/utils/calculations.ts
  - src/utils/calculations.test.ts
  - src/app/page.tsx
  - src/app/bills/[share_token]/edit/page.tsx
autonomous: true
requirements: []

must_haves:
  truths:
    - "src/actions/bill-actions.ts exists and all bill CRUD server actions work"
    - "src/utils/calculations.ts exists with pure calculation and formatting functions"
    - "src/lib/ contains only supabase.ts and utils.ts (external lib tools)"
    - "All existing tests pass after the move"
    - "Build compiles with no TypeScript errors"
  artifacts:
    - path: "src/actions/bill-actions.ts"
      provides: "Server actions for bill CRUD"
      exports: ["createBill", "getBillByShareToken", "updateBillName", "updateBillTip", "deleteBill"]
    - path: "src/utils/calculations.ts"
      provides: "Pure calculation and formatting functions"
      exports: ["formatCurrency", "calculatePersonSubtotals", "calculateTipShares"]
    - path: "src/utils/calculations.test.ts"
      provides: "Co-located test file for calculations"
  key_links:
    - from: "src/actions/bill-actions.ts"
      to: "src/lib/supabase.ts"
      via: "import { supabase } from '@/lib/supabase'"
      pattern: "@/lib/supabase"
    - from: "src/app/page.tsx"
      to: "src/actions/bill-actions.ts"
      via: "import { createBill } from '@/actions/bill-actions'"
      pattern: "@/actions/bill-actions"
    - from: "src/app/bills/[share_token]/edit/page.tsx"
      to: "src/actions/bill-actions.ts"
      via: "import { ... } from '@/actions/bill-actions'"
      pattern: "@/actions/bill-actions"
---

<objective>
Reorganize src/lib/ by separating concerns into purpose-named directories: server actions go to src/actions/, pure utility functions go to src/utils/, and external-tool wrappers (supabase client, shadcn cn) stay in src/lib/.

Purpose: Makes the codebase easier to navigate — you can immediately tell what a file does from its directory. src/lib/ currently mixes three different concerns: server actions, pure functions, and external lib wrappers.
Output: New src/actions/ and src/utils/ directories with moved files, all import paths updated, old files deleted.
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
  <name>Task 1: Move bill-actions.ts to src/actions/ and calculations to src/utils/</name>
  <files>
    src/actions/bill-actions.ts
    src/utils/calculations.ts
    src/utils/calculations.test.ts
  </files>
  <action>
    Create two new directories and move files with updated internal imports:

    1. Create src/actions/bill-actions.ts — copy content of src/lib/bill-actions.ts verbatim, then update the single internal import on line 3 from:
       `import { supabase } from '@/lib/supabase';`
       to:
       `import { supabase } from '@/lib/supabase';`
       (no change needed — supabase stays in src/lib/)

    2. Create src/utils/calculations.ts — copy content of src/lib/calculations.ts verbatim. No import changes needed (it only imports from @/types).

    3. Create src/utils/calculations.test.ts — copy content of src/lib/calculations.test.ts, updating its import on line 6 from:
       `from "@/lib/calculations"`
       to:
       `from "@/utils/calculations"`

    4. Delete the three old files:
       - src/lib/bill-actions.ts
       - src/lib/calculations.ts
       - src/lib/calculations.test.ts

    After this task, src/lib/ contains only: supabase.ts and utils.ts.
  </action>
  <verify>
    <automated>ls /Users/fgarridob/projects/bill-splitter/src/actions/bill-actions.ts /Users/fgarridob/projects/bill-splitter/src/utils/calculations.ts /Users/fgarridob/projects/bill-splitter/src/utils/calculations.test.ts && ! test -f /Users/fgarridob/projects/bill-splitter/src/lib/bill-actions.ts && echo "Files in place"</automated>
  </verify>
  <done>src/actions/bill-actions.ts and src/utils/calculations.ts exist; src/lib/bill-actions.ts and src/lib/calculations.ts are gone.</done>
</task>

<task type="auto">
  <name>Task 2: Update import paths in consuming pages and verify build</name>
  <files>
    src/app/page.tsx
    src/app/bills/[share_token]/edit/page.tsx
  </files>
  <action>
    Update two consumer files to point to the new locations:

    1. src/app/page.tsx — change import on line 5 from:
       `import { createBill } from '@/lib/bill-actions';`
       to:
       `import { createBill } from '@/actions/bill-actions';`

    2. src/app/bills/[share_token]/edit/page.tsx — change import on line 10 from:
       `} from '@/lib/bill-actions';`
       to:
       `} from '@/actions/bill-actions';`

    Then verify the full build compiles and all tests pass. Do NOT use grep/sed — use the Write tool to rewrite each file with the updated import (read the file first, change only the import line, write back).
  </action>
  <verify>
    <automated>cd /Users/fgarridob/projects/bill-splitter && pnpm vitest run src/utils/calculations.test.ts && pnpm build 2>&1 | tail -20</automated>
    <manual>Confirm build output shows no TypeScript errors and test suite reports all passing.</manual>
  </verify>
  <done>pnpm build exits 0 with no TypeScript errors; pnpm vitest run src/utils/calculations.test.ts passes all tests.</done>
</task>

</tasks>

<verification>
After both tasks:
- `ls src/lib/` shows only supabase.ts and utils.ts
- `ls src/actions/` shows bill-actions.ts
- `ls src/utils/` shows calculations.ts and calculations.test.ts
- `pnpm test` passes all tests
- `pnpm build` exits with code 0
- No file anywhere imports from `@/lib/bill-actions` or `@/lib/calculations`
</verification>

<success_criteria>
- src/lib/ contains exactly: supabase.ts, utils.ts
- src/actions/ contains: bill-actions.ts
- src/utils/ contains: calculations.ts, calculations.test.ts
- All tests pass (pnpm test)
- Build succeeds (pnpm build)
- No stale @/lib/bill-actions or @/lib/calculations imports remain
</success_criteria>

<output>
After completion, create `.planning/quick/1-reorganize-src-lib-folder-move-bill-acti/1-SUMMARY.md`
</output>
