---
phase: quick
plan: 4
type: execute
wave: 1
depends_on: []
files_modified:
  - CLAUDE.md
autonomous: true
requirements: []
must_haves:
  truths:
    - "CLAUDE.md Architecture section documents src/actions/ and src/utils/ alongside src/lib/"
    - "No documentation references src/lib/ for server actions or pure utilities"
  artifacts:
    - path: "CLAUDE.md"
      provides: "Accurate Architecture section reflecting current folder layout"
      contains: "src/actions/"
  key_links: []
---

<objective>
Update CLAUDE.md to reflect the current src/ folder structure: src/actions/ (server actions), src/utils/ (pure utilities), src/lib/ (Supabase client + shadcn cn() only).

Purpose: After quick tasks 1-2 reorganized the src/lib/ folder, the Architecture section in CLAUDE.md still describes src/lib/ as "Utilities and clients" without mentioning the two new directories. Future Claude sessions will misplace new files without accurate guidance.

Output: Updated CLAUDE.md with correct Architecture bullet points.
</objective>

<execution_context>
@/Users/fgarridob/.claude/get-shit-done/workflows/execute-plan.md
@/Users/fgarridob/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@/Users/fgarridob/projects/bill-splitter/.planning/PROJECT.md
@/Users/fgarridob/projects/bill-splitter/.planning/STATE.md
@/Users/fgarridob/projects/bill-splitter/CLAUDE.md
</context>

<tasks>

<task type="auto">
  <name>Task 1: Update CLAUDE.md Architecture section</name>
  <files>CLAUDE.md</files>
  <action>
    In the `## Architecture` section, replace the single `Lib` bullet with three bullets that reflect the current structure:

    Current (line 72):
    ```
    - **Lib**: Utilities and clients in `src/lib/` (Supabase client, shadcn utils)
    ```

    Replace with:
    ```
    - **Actions**: Server actions in `src/actions/` (data-access functions using Supabase)
    - **Utils**: Pure utility functions in `src/utils/` (calculations, formatting — no side effects)
    - **Lib**: External service clients in `src/lib/` (Supabase client `supabase.ts`, shadcn `utils.ts`)
    ```

    Do not change any other lines in the file.
  </action>
  <verify>
    <automated>grep -n "src/actions\|src/utils\|src/lib" /Users/fgarridob/projects/bill-splitter/CLAUDE.md</automated>
    <manual>Confirm three distinct bullets appear in the Architecture section, each describing a different folder with its purpose.</manual>
  </verify>
  <done>
    CLAUDE.md Architecture section lists src/actions/, src/utils/, and src/lib/ as separate bullets with accurate descriptions matching the actual directory contents.
  </done>
</task>

</tasks>

<verification>
- `grep "Actions\|Utils\|Lib" CLAUDE.md` shows three architecture bullets
- No mention of server actions or calculations under `src/lib/`
- `pnpm build` still passes (CLAUDE.md is documentation only, no build impact)
</verification>

<success_criteria>
CLAUDE.md Architecture section accurately maps all three src/ subdirectories with distinct, correct descriptions. A future Claude session opening this file will place server actions in src/actions/, pure utilities in src/utils/, and external clients in src/lib/.
</success_criteria>

<output>
After completion, create `.planning/quick/4-update-docs-to-reflect-new-folder-struct/4-SUMMARY.md`
</output>
