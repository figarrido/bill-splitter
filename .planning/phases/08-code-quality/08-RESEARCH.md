# Phase 8: Code Quality - Research

**Researched:** 2026-03-02
**Domain:** TypeScript dead code removal, import normalization, documentation consistency
**Confidence:** HIGH

## Summary

Phase 8 is a targeted tech debt cleanup with no new features and no library introductions. All five success criteria are surgical edits to existing source files identified in the v1.0 Milestone Audit (`v1.0-MILESTONE-AUDIT.md`). The domain is pure TypeScript/documentation hygiene: one dead type export, one dead null-coalescing fallback, one inconsistent import path, one stale comment, and one outdated VERIFICATION.md frontmatter field.

Every change is narrow and low-risk. The `BillSummary` type removal requires a ripgrep sweep to confirm zero consumers before deletion — if any consumer exists TypeScript will immediately surface it. The `?? 1` removal has direct test coverage in `calculations.test.ts` that will catch any regression. The import normalization (`@/types` → `@/types/index`) is a no-op at runtime — both paths resolve to the same module via the `@/*` alias. The placeholder comment removal and VERIFICATION.md frontmatter update involve no compiled code at all.

The two planned task files map cleanly to the two scopes: source code changes (08-01) and documentation fixes (08-02). No new dependencies are required. The test command `pnpm vitest run src/utils/calculations.test.ts` validates task 01 fully; task 02 has no automated test but is a documentation-only change verifiable by reading the file.

**Primary recommendation:** Execute changes in the order listed in success criteria — type removal first, then dead code, then import fix, then comment removal, then docs update. Each step is independently verifiable.

## Standard Stack

### Core
| Tool | Version | Purpose | Why Standard |
|------|---------|---------|--------------|
| TypeScript | (project version, ~5.x) | Type checking — confirms BillSummary has zero consumers after removal | `pnpm tsc --noEmit` exits 0 = safe |
| Vitest | (project version) | Unit test suite — guards the `?? 1` removal | `pnpm vitest run src/utils/calculations.test.ts` |
| ESLint | (project version) | Linting — confirms import normalization is accepted | `pnpm lint` |

No new installations needed. All tools already present in the project.

**Verification commands (no install required):**
```bash
pnpm tsc --noEmit
pnpm vitest run src/utils/calculations.test.ts
pnpm lint
```

## Architecture Patterns

### Current Project Structure (relevant files only)
```
src/
├── types/
│   └── index.ts          # BillSummary lives here — confirmed unused
├── utils/
│   ├── calculations.ts   # Dead ?? 1 fallback at line 43; bare @/types import at line 1
│   └── calculations.test.ts  # Covers calculatePersonSubtotals; will catch regression
└── app/
    └── bills/[share_token]/edit/
        └── page.tsx      # Placeholder comment (lines 278-279 per audit — see note below)
.planning/phases/
├── 02-bill-persistence/
│   └── 02-VERIFICATION.md  # frontmatter: status: passed (already correct — see note)
└── 05-bill-summary/
    └── 05-VERIFICATION.md  # frontmatter: status: human_needed → needs update to: passed
```

### Pattern 1: Dead Export Removal
**What:** Remove an exported type that has zero import consumers in the codebase.
**When to use:** After confirming zero consumers via grep and TypeScript compilation.
**Steps:**
1. Grep entire `src/` for `BillSummary` — confirms zero consumers
2. Delete lines 42-48 from `src/types/index.ts`
3. Run `pnpm tsc --noEmit` — zero errors = safe

**Current state (confirmed by reading the file):**
```typescript
// src/types/index.ts lines 42-48 — TO BE DELETED
/**
 * Full computed summary for a bill.
 * `has_unassigned_items` is true when at least one item has no assignees.
 */
export type BillSummary = {
  bill: Bill;
  people: Person[];
  items: ItemWithAssignees[];
  totals: PersonTotal[];
  has_unassigned_items: boolean;
};
```

Only one reference exists in the entire codebase (confirmed by Grep): `src/types/index.ts:42` itself — the definition. No import consumers.

### Pattern 2: Dead Null-Coalescing Fallback Removal
**What:** Remove `?? 1` from `item.quantity ?? 1` at `calculations.ts:43`.
**Context:** `quantity` became a required non-null DB field in Phase 3 (`integer not null default 1`). The fallback was defensive code written in Phase 1 before the column existed — now unreachable.
**Steps:**
1. Change `item.price_cents * (item.quantity ?? 1)` → `item.price_cents * item.quantity`
2. Run `pnpm vitest run src/utils/calculations.test.ts` — all tests pass = no regression

**Current state (confirmed by reading the file):**
```typescript
// src/utils/calculations.ts line 43 — BEFORE
const total = item.price_cents * (item.quantity ?? 1);

// AFTER
const total = item.price_cents * item.quantity;
```

The `ItemWithAssignees` type is `Item & { assignee_ids: string[] }`. `Item` is the DB row type with `quantity: number` (required). TypeScript will enforce this at compile time.

### Pattern 3: Import Path Normalization
**What:** Change bare `@/types` import to `@/types/index` for consistency with all other files.
**Current state (confirmed by reading the file):**
```typescript
// src/utils/calculations.ts line 1 — BEFORE
import type { ItemWithAssignees, Person, PersonTotal } from "@/types";

// AFTER
import type { ItemWithAssignees, Person, PersonTotal } from "@/types/index";
```

Both paths resolve to the same module. This is a style-only change with zero runtime effect. TypeScript and ESLint will accept either form. The change brings `calculations.ts` in line with every other file that imports from types.

### Pattern 4: Comment Removal
**What:** Remove the stale "Placeholder area for future phases" comment from `edit/page.tsx`.
**Important note from direct file inspection:** The comment was NOT found at lines 278-279 in the current file. The current `edit/page.tsx` is 343 lines and lines 278-279 contain `type="button"` and `onClick={handleDeleteClick}` — no placeholder comment is present. The comment may have been removed during Phase 7 work.

**The planner must verify before acting:**
- Search for `placeholder area` or `future phases` in `edit/page.tsx` using grep before scheduling this task.
- If not found: success criterion is already met; skip or mark as pre-done.
- If found elsewhere in the file: remove that comment block.

### Pattern 5: VERIFICATION.md Frontmatter Update
**What:** Update `status: human_needed` → `status: passed` in Phase 05 VERIFICATION.md.
**Confirmed current state (read directly):**

| File | Current frontmatter status | Needs update? |
|------|---------------------------|---------------|
| `.planning/phases/02-bill-persistence/02-VERIFICATION.md` | `status: passed` | NO — already correct |
| `.planning/phases/05-bill-summary/05-VERIFICATION.md` | `status: human_needed` | YES |

Phase 05 justification: All 7 verification flows confirmed by human tester on 2026-03-02 (recorded in 05-03-SUMMARY.md). The `human_needed` status was set by the automated verifier before human sign-off and was never updated. The body of the VERIFICATION.md itself acknowledges this: "Status is `human_needed` rather than `passed` because 2 of 8 truths involve browser-only behavior ... These were verified by human tester in plan 05-03 on 2026-03-02."

The frontmatter change is a one-line YAML edit:
```yaml
# BEFORE
status: human_needed

# AFTER
status: passed
```

### Anti-Patterns to Avoid
- **Over-scoping:** These five changes are the complete scope. Do not refactor surrounding code, add tests, or improve comments beyond the specified items.
- **Type removal without grep verification:** Always confirm zero consumers before deleting an exported type. TypeScript compilation is the final safety net.
- **Changing both `?? 1` instances:** There are two `?? 1` patterns in `calculations.ts` — lines 43 and 51. Only line 43 is in scope (the `item.quantity ?? 1` for item total calculation). Line 51 is `(totals.get(person.person_id) ?? 0)` which is a Map.get() null guard — correct and necessary, do NOT remove it.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Confirming zero consumers of BillSummary | Manual file-by-file audit | `pnpm tsc --noEmit` + grep | TypeScript immediately errors if any consumer remains |
| Verifying `?? 1` removal safety | Manual trace through callers | `pnpm vitest run src/utils/calculations.test.ts` | 21 test cases in calculations.test.ts cover all quantity/split scenarios |

**Key insight:** The project's existing TypeScript + Vitest setup is the verification mechanism. No new tooling is needed.

## Common Pitfalls

### Pitfall 1: Removing the Wrong `?? 1` Pattern
**What goes wrong:** `calculations.ts` has two null-coalescing patterns. Removing the Map.get guard on line 51 would introduce a bug where persons not found in the totals Map would show `NaN` instead of `0`.
**Why it happens:** Both patterns look similar syntactically.
**How to avoid:** Target only `item.quantity ?? 1` (line 43). The `totals.get(...) ?? 0` on line 51 is NOT dead code.
**Warning signs:** If tests fail after the change, the wrong line was edited.

### Pitfall 2: Assuming Phase 02 VERIFICATION.md Needs Updating
**What goes wrong:** The audit says "Phase 02 and Phase 05 VERIFICATION.md frontmatter updated." But Phase 02's frontmatter already reads `status: passed`. Attempting to change it from `human_needed` → `passed` would be a no-op or introduce confusion.
**Why it happens:** The audit noted a body/frontmatter inconsistency for Phase 02, but subsequent verification (02-05-SUMMARY.md) resolved it and the frontmatter was already updated to `passed`.
**How to avoid:** Read Phase 02 VERIFICATION.md before making any change. If frontmatter already says `passed`, this item is done — log it and move on.

### Pitfall 3: Placeholder Comment May Already Be Gone
**What goes wrong:** `edit/page.tsx` lines 278-279 currently contain `type="button"` and `onClick={handleDeleteClick}` — no placeholder comment is present in the current file. The comment was recorded in the Phase 02 audit but may have been removed during Phase 7 changes.
**Why it happens:** Phase 7 added Home links and Enter key handlers, editing `edit/page.tsx`. The file grew from 283 to 343 lines, suggesting substantial changes.
**How to avoid:** Grep for the comment text before scheduling task 01 work. Mark the criterion as pre-satisfied if not found.

### Pitfall 4: Breaking the `@/types` Import Chain
**What goes wrong:** Normalizing `@/types` → `@/types/index` in `calculations.ts` while simultaneously removing `BillSummary` from `index.ts`. Both changes are safe independently; they are doubly safe together since `calculations.ts` never imports `BillSummary`.
**Why it happens:** Doing both changes in the same wave without running tsc between them could mask a different issue.
**How to avoid:** Run `pnpm tsc --noEmit` after each individual change.

## Code Examples

Verified patterns from direct file inspection:

### BillSummary location (to be deleted)
```typescript
// Source: src/types/index.ts lines 42-48 (confirmed by Read tool)
/**
 * Full computed summary for a bill.
 * `has_unassigned_items` is true when at least one item has no assignees.
 */
export type BillSummary = {
  bill: Bill;
  people: Person[];
  items: ItemWithAssignees[];
  totals: PersonTotal[];
  has_unassigned_items: boolean;
};
```

### Dead fallback location (to be changed)
```typescript
// Source: src/utils/calculations.ts line 43 (confirmed by Read tool)
// BEFORE:
const total = item.price_cents * (item.quantity ?? 1);

// AFTER:
const total = item.price_cents * item.quantity;
```

### Import to normalize
```typescript
// Source: src/utils/calculations.ts line 1 (confirmed by Read tool)
// BEFORE:
import type { ItemWithAssignees, Person, PersonTotal } from "@/types";

// AFTER:
import type { ItemWithAssignees, Person, PersonTotal } from "@/types/index";
```

### VERIFICATION.md frontmatter to update
```yaml
# Source: .planning/phases/05-bill-summary/05-VERIFICATION.md lines 1-5 (confirmed by Read tool)
# BEFORE:
---
phase: 05-bill-summary
verified: 2026-03-02T04:00:00Z
status: human_needed
score: 8/8 must-haves verified

# AFTER:
---
phase: 05-bill-summary
verified: 2026-03-02T04:00:00Z
status: passed
score: 8/8 must-haves verified
```

## Open Questions

1. **Placeholder comment in edit/page.tsx**
   - What we know: The audit logged "Placeholder area for future phases" at lines 278-279. Direct inspection of the current file shows those lines contain `type="button"` and `onClick={handleDeleteClick}` — no comment present.
   - What's unclear: Whether the comment was removed during Phase 7 editing or was always absent from that specific line range.
   - Recommendation: Planner should verify with a grep before creating task 08-01. If absent, mark criterion 4 as pre-satisfied and omit the step from the task.

2. **Phase 02 VERIFICATION.md update**
   - What we know: The phase goal says update Phase 02 frontmatter from `human_needed` → `passed`. The current file already reads `status: passed`.
   - What's unclear: Whether the original audit's note was a documentation inconsistency that has since been resolved, or whether the success criterion was written for a time before the fix.
   - Recommendation: Planner should note that Phase 02 VERIFICATION.md is already `status: passed` — task 08-02 only needs to update Phase 05.

## Sources

### Primary (HIGH confidence)
- Direct file reads: `src/types/index.ts`, `src/utils/calculations.ts`, `src/utils/calculations.test.ts`, `src/app/bills/[share_token]/edit/page.tsx` — confirmed current state of all files needing changes
- Direct file reads: `.planning/phases/02-bill-persistence/02-VERIFICATION.md`, `.planning/phases/05-bill-summary/05-VERIFICATION.md` — confirmed frontmatter status
- `.planning/v1.0-MILESTONE-AUDIT.md` — authoritative source for all tech debt items; this is the document that defines what Phase 8 must fix

### Secondary (MEDIUM confidence)
- `.planning/STATE.md` — project decisions and phase history
- `.planning/REQUIREMENTS.md` — confirms all v1 requirements satisfied; Phase 8 has no requirement IDs

## Metadata

**Confidence breakdown:**
- Source code changes (BillSummary, ?? 1, import): HIGH — files read directly, current state confirmed
- Documentation changes (VERIFICATION.md): HIGH — files read directly, frontmatter confirmed
- Placeholder comment status: MEDIUM — file read directly but comment not found; audit reference may be stale

**Research date:** 2026-03-02
**Valid until:** 2026-04-01 (stable codebase, no fast-moving dependencies)
