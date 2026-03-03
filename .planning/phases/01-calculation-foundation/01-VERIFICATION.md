---
phase: 01-calculation-foundation
verified: 2026-02-24T12:53:30Z
status: passed
score: 7/7 must-haves verified
re_verification: false
gaps: []
---

# Phase 1: Calculation Foundation — Verification Report

**Phase Goal:** Implement the pure calculation and currency utility layer — calculatePersonSubtotals, calculateTipShares, formatCurrency — with full Vitest test coverage. Zero floating-point arithmetic. CLP locale.
**Verified:** 2026-02-24T12:53:30Z
**Status:** PASSED
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Given items with prices, quantities, and assignees, calculatePersonSubtotals returns the correct cents amount per person | VERIFIED | 9 unit tests covering all spec cases pass; function uses `price_cents * (quantity ?? 1)`, integer math only |
| 2 | Integer remainder in equal splits goes to the first person alphabetically by name (not by UUID) | VERIFIED | Test uses UUIDs in non-alphabetical order (zzz-alice, aaa-bob, mmm-charlie); `localeCompare` sort by name confirmed in implementation; test `gives remainder to alphabetically-first person` passes |
| 3 | calculateTipShares distributes tip proportionally; the sum of all shares equals tipAmount exactly | VERIFIED | 5 unit tests including stress test with awkward numbers (33/33/34 split, tip=17); last-person residual pattern confirmed in code |
| 4 | When bill subtotal is zero, calculateTipShares returns zero for all people (no division by zero) | VERIFIED | Explicit guard `if (billSubtotal === 0 \|\| tipAmount === 0)` at line 77; test `returns all zeros when billSubtotal is 0` passes |
| 5 | formatCurrency(1500) returns '$1.500' — CLP locale, no decimals, period as thousands separator | VERIFIED | `pnpm vitest run` passes test `formats 1500 as $1.500 (CLP locale)` — confirmed output '$1.500' |
| 6 | Changing locale/currency requires editing exactly one file (src/lib/calculations.ts constants) | VERIFIED | `const LOCALE = "es-CL"` and `const CURRENCY = "CLP"` at lines 4-5; module-level formatter uses only these two constants; no locale/currency strings anywhere else in the file |
| 7 | All calculation logic has passing Vitest unit tests (pnpm test exits 0) | VERIFIED | `pnpm vitest run src/lib/calculations.test.ts`: 18 tests, 1 test file — all passed. `pnpm tsc --noEmit` exits 0. |

**Score:** 7/7 truths verified

---

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/types/index.ts` | ItemWithAssignees extended with `quantity?: number` | VERIFIED | Line 27: `quantity?: number; // Added Phase 1 — DB column arrives Phase 3; default 1 until then` — present and correctly typed |
| `src/lib/calculations.ts` | Exports calculatePersonSubtotals, calculateTipShares, formatCurrency; min 60 lines | VERIFIED | 93 lines; all three functions exported (`export function` confirmed on lines 13, 26, 72); integer-only math; no floating-point |
| `src/lib/calculations.test.ts` | Vitest unit tests for all three functions; min 80 lines | VERIFIED | 220 lines; 18 tests across 3 describe blocks; covers all spec cases from the plan |

All artifacts: exist, substantive (above minimum line counts, contain specified exports/patterns), and wired.

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `src/lib/calculations.ts` | `src/types/index.ts` | `import type { ItemWithAssignees, Person, PersonTotal }` | WIRED | Line 1: `import type { ItemWithAssignees, Person, PersonTotal } from "@/types";` — exact pattern match |
| `src/lib/calculations.test.ts` | `src/lib/calculations.ts` | `import { calculatePersonSubtotals, calculateTipShares, formatCurrency }` | WIRED | Lines 2-6: named import of all three functions from `@/lib/calculations`; all three called in tests |

---

### Requirements Coverage

| Requirement | Description | Status | Evidence |
|-------------|-------------|--------|----------|
| ASGN-03 | Item cost is split evenly among all assignees; integer remainder goes to first person alphabetically | SATISFIED | `calculatePersonSubtotals` implements exact spec: `localeCompare` name-sort, remainder on index 0; 9 passing tests including explicit UUID-order vs name-order test |
| TIP-03 | Tip distributed proportionally: `(person subtotal / bill subtotal) × tip amount` | SATISFIED | `calculateTipShares` implements: `Math.floor((pt.total_cents / billSubtotal) * tipAmount)` with last-person residual; 5 passing tests including sum-exact stress test |
| CURR-02 | Currency display logic abstracted behind a utility; locale/format changeable without touching every component | SATISFIED | `formatCurrency` is the single utility; LOCALE/CURRENCY module-level constants are the only change point; no locale strings scattered across components |

No orphaned requirements — all three IDs declared in PLAN frontmatter match REQUIREMENTS.md Phase 1 assignments.

---

### Anti-Patterns Found

None detected.

| Category | Check | Result |
|----------|-------|--------|
| Floating-point arithmetic | `.toFixed`, `/ 100`, `parseFloat` in calculations.ts | Clean — none found |
| Placeholder implementations | `return null`, `return {}`, `return []`, TODO/FIXME | Clean — none found |
| Stub patterns | Empty handlers, console.log-only implementations | Clean — none found |
| UUID-based sort | Sort by `person_id` instead of `name` | Clean — `localeCompare` on `.name` confirmed |
| Per-call formatter instantiation | `new Intl.NumberFormat` inside function body | Clean — module-level instance |

---

### Human Verification Required

None. All truths are verifiable programmatically. The `formatCurrency` output '$1.500' was confirmed by the test suite running against the real `Intl.NumberFormat` in the Node.js environment — no UI rendering required.

---

### Commits Verified

| Hash | Type | Description |
|------|------|-------------|
| `7ec0949` | test | RED: failing tests + type augmentation |
| `67953e3` | feat | GREEN: implement calculatePersonSubtotals, calculateTipShares, formatCurrency |

Both commits present in git log. TDD workflow followed as planned.

---

### Summary

Phase 1 goal is fully achieved. The three functions exist, are substantive (93 lines of implementation, 220 lines of tests), are correctly wired to their types, and all 18 unit tests pass. No floating-point arithmetic is present. The currency locale is controlled by exactly two constants in one file. All three requirement IDs (ASGN-03, TIP-03, CURR-02) are satisfied by verifiable implementation evidence.

The codebase is ready for Phase 2 to depend on `src/lib/calculations.ts` and `src/types/index.ts`.

---

_Verified: 2026-02-24T12:53:30Z_
_Verifier: Claude (gsd-verifier)_
