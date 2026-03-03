---
phase: quick
plan: 3
type: execute
wave: 1
depends_on: []
files_modified:
  - plans/01-mvp.md
  - CLAUDE.md
autonomous: true
requirements: []

must_haves:
  truths:
    - "The plans/ directory no longer exists in the repository"
    - "CLAUDE.md no longer references the plans/ folder"
  artifacts:
    - path: "CLAUDE.md"
      provides: "Updated project guidance without stale plans/ reference"
  key_links: []
---

<objective>
Remove the legacy `plans/` folder (which predates the current `.planning/` GSD workflow) and scrub its stale reference from CLAUDE.md.

Purpose: The `plans/` folder served as informal scratch planning before the structured `.planning/` workflow was adopted. It is now obsolete and misleading — CLAUDE.md still points developers to `plans/` as the canonical feature-planning location, which conflicts with how planning is actually done.
Output: `plans/` deleted from git, `CLAUDE.md` updated to remove the stale Plans section.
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
  <name>Task 1: Delete plans/ folder from git and remove stale CLAUDE.md reference</name>
  <files>plans/01-mvp.md, CLAUDE.md</files>
  <action>
    1. Remove the entire `plans/` directory from the repository using `git rm -r plans/`.

    2. Edit `CLAUDE.md` to delete the **Plans** section (lines 68-78 approximately). The section reads:

    ```
    ## Plans

    Feature plans live in `plans/`, one file per milestone, numbered in order:

    ```
    plans/
      01-mvp.md          ← active
      02-<next>.md       ← future
    ```

    When starting a new feature cycle, create the next numbered file in `plans/`.
    ```

    Remove this entire section (heading + body). Do NOT remove any other section. The surrounding sections are `## Commands` (above) and `## Architecture` (below) — leave both intact.

    Do NOT add a replacement section. The GSD `.planning/` workflow is the current approach and is already self-describing.
  </action>
  <verify>
    <automated>cd /Users/fgarridob/projects/bill-splitter && test ! -d plans && grep -c "plans/" CLAUDE.md | grep -q "^0$" && echo "OK" || echo "FAIL"</automated>
    <manual>Confirm `plans/` directory is gone and `CLAUDE.md` no longer mentions `plans/`.</manual>
  </verify>
  <done>`plans/` directory does not exist; `CLAUDE.md` contains no reference to `plans/`; `pnpm build` still succeeds with no TypeScript errors.</done>
</task>

</tasks>

<verification>
- `ls plans/` → "No such file or directory"
- `grep "plans/" CLAUDE.md` → no output
- `pnpm build` passes (no TypeScript or lint errors introduced)
</verification>

<success_criteria>
The `plans/` folder is fully removed from version control. CLAUDE.md accurately reflects the current GSD `.planning/` workflow as the single source of planning truth.
</success_criteria>

<output>
After completion, create `.planning/quick/3-remove-legacy-plans-folder/3-SUMMARY.md` with:
- What was done
- Files changed
- Commit SHA
</output>
