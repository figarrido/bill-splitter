# Project Retrospective

*A living document updated after each milestone. Lessons feed forward into future planning.*

---

## Milestone: v1.0 — MVP

**Shipped:** 2026-03-03
**Phases:** 8 | **Plans:** 24 | **Timeline:** 8 days (2026-02-24 → 2026-03-03)

### What Was Built

- `calculatePersonSubtotals` + `calculateTipShares` + `formatCurrency` — integer-only calculation engine with 18 unit tests
- Full bill CRUD (create/view/edit/delete) backed by Supabase with share_token URL routing
- Keyboard-driven item entry: Tab/Enter flow, deduplication by name+price, sticky subtotal/tip footer
- Participant management + item-centric chip assignment UI with orange unassigned warnings
- Async Server Component summary page with per-person totals and clipboard CopyButton — no auth
- Home page listing recent bills with create form, completing the product loop
- Phase 7 gap closure: Home nav links on both edit and summary pages, Enter key on item name input
- Phase 8 code quality: removed dead `BillSummary` type, `?? 1` fallback, normalized import, cleared stale comment

### What Worked

- **GSD phased execution:** Splitting work into 8 phases with clear goals and VERIFICATION.md gates caught issues early (chip toggle bug in Phase 4 found during human verification, not production)
- **Integer-first data model:** Decided on price_cents + integer tip_percentage upfront — zero floating-point bugs throughout the milestone; no revisiting needed
- **Checkpoint plans (human verification):** Phases 2, 3, 4, 5, 6 each had a checkpoint plan that forced human verification before marking the phase complete — caught real bugs (Phase 4 chip bug, Phase 3 Tab flow)
- **3-source requirements cross-reference:** VERIFICATION.md + SUMMARY frontmatter + REQUIREMENTS.md traceability made the milestone audit fast and confident — no surprises
- **Pure data-access server actions pattern:** `no revalidatePath/redirect` rule kept server actions testable and reusable; adopted from Phase 2 and held consistently across all 7 phases that touched actions
- **Quick task workflow:** File reorganization (src/lib → src/actions/src/utils) executed atomically in 4 quick tasks with proper commits — didn't pollute phase plans

### What Was Inefficient

- **Phase 7 and Phase 8 as audit-driven phases:** Navigation dead-ends (Home links, Enter on name field) and dead code (BillSummary, `?? 1`) were correctly identified by the Phase 6 audit but required two full gap-closure phases. A tighter definition of Phase 6's "completion" could have caught these before the audit.
- **Supabase client typing:** Using untyped `createClient()` required local workaround interfaces in `person.ts`. This created minor friction in Phase 4 without being solved — a v1.1 candidate.
- **VERIFICATION.md frontmatter inconsistency:** Phase 02 and Phase 05 had `status: human_needed` in frontmatter even after human verification was completed, requiring Phase 8 Plan 02 to correct it. The verification workflow should auto-update frontmatter when human sign-off is recorded.
- **54 pre-existing lint errors:** Existed from project scaffold; never addressed. Phase 8 explicitly declared them out of scope, but they add friction to any lint-aware tooling.

### Patterns Established

- **Prefixed primary keys** (`bill_id`, `item_id`, `person_id`) — joins unambiguous, self-documenting column names
- **Declarative schema + `pnpm db:diff`** — never hand-craft migrations; diff from schema files is the source of truth
- **Ternary over `&&` for conditional JSX** — prevents `react/jsx-no-leaked-render` with `0` values
- **Uncontrolled inputs + `defaultValue` + `onBlur`** for existing-row editing — avoids per-field useState per row
- **Page-level state coordinator** — edit page owns `bill`, `people[]`, threads down to child components; child components callback up via `onAdd`/`onRemove`/`onUnassignedChange`
- **`setAssignees` delete-then-insert (idempotent replace-all)** — no partial-state bugs, consistent semantics

### Key Lessons

1. **Plan checkpoint phases.** Phases 2–6 had explicit human verification checkpoint plans (e.g., 02-05, 03-04, 04-04). These were the highest-value plans in the milestone — they forced real browser testing and caught a non-trivial bug (Phase 4 chip persistence). Never skip checkpoints for UX-heavy features.
2. **Audit before completing.** Running `/gsd:audit-milestone` before `/gsd:complete-milestone` surfaced real gaps (missing Home links, Enter key on name input, dead BillSummary type) that were then closed in Phases 7–8. The audit loop is worth the context cost.
3. **Integer types everywhere monetary.** `price_cents`, `tip_percentage`, `quantity` — all integers, all non-null with defaults. Zero rounding bugs, zero nullable handling code. Establish this early and hold the line.
4. **Scope gap-closure phases tightly.** Phase 7 (2 plans, 2 commits) and Phase 8 (2 plans, 3 commits) were each fast and clean because the audit enumerated the exact items to fix. Small, well-scoped cleanup phases are preferable to bloating earlier phases.

### Cost Observations

- Model mix: primary sessions used Sonnet 4.6 (orchestrator); Sonnet (integration checker, verifier agents)
- Sessions: ~10-15 sessions across 8 days
- Notable: Phase 4 (people + assignment chips) was the highest-complexity phase — required a bug fix commit (`5d12254`) caught by human verification; the chip toggle bug was a subtle state-closure issue

---

## Cross-Milestone Trends

### Process Evolution

| Milestone | Phases | Plans | Key Process Change |
|-----------|--------|-------|--------------------|
| v1.0 | 8 | 24 | First milestone — established all baseline patterns |

### Cumulative Quality

| Milestone | Unit Tests | Requirement Coverage | Tech Debt Shipped |
|-----------|------------|---------------------|-------------------|
| v1.0 | 18 | 27/27 (100%) | 3 items (lint, untyped client, doc artifact) |

### Top Lessons (Verified Across Milestones)

1. Human verification checkpoint plans catch real bugs that static analysis misses — always include them for UX features
2. Integer-only monetary values eliminate an entire class of bugs; establish this constraint before Phase 1
