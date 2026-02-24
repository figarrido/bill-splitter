# Phase 1: Calculation Foundation - Research

**Researched:** 2026-02-24
**Domain:** Pure TypeScript utility functions — integer arithmetic, proportional distribution, currency formatting
**Confidence:** HIGH

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| ASGN-03 | Item cost split evenly among all assignees; integer remainder goes to first person alphabetically | Covered by Equal Split Pattern: `Math.floor(price / n)` with sorted-assignee remainder logic |
| TIP-03 | Tip distributed proportionally — `(person_subtotal / bill_subtotal) × tip_amount`; integer remainder handling required | Covered by Proportional Tip Pattern: floor-and-assign-remainder-to-last strategy |
| CURR-02 | Currency display logic abstracted behind a single utility; locale change requires editing one file | Covered by `Intl.NumberFormat` utility pattern with a single config constant |
</phase_requirements>

## Summary

Phase 1 creates three pure TypeScript utility functions (no React, no Supabase) that every subsequent phase consumes: an equal-split calculator, a proportional tip distributor, and a currency formatter. The domain is integer arithmetic with careful remainder handling — the project deliberately stores all monetary values as integers (cents = pesos for CLP) to avoid floating-point drift, so every function must stay in integer space.

The calculation layer operates on the existing TypeScript types (`ItemWithAssignees`, `Person`, `PersonTotal`) already defined in `src/types/index.ts`. The DB schema currently lacks a `quantity` column on `items` (that arrives in Phase 3, ITEM-02), but the split calculator must accept quantity as a parameter from day one so Phase 3 can pass it without touching this module.

All three functions are pure and have no side effects, making them ideal for co-located Vitest unit tests. The test framework (Vitest 4.0.18, jsdom, `@testing-library/jest-dom`) is already installed and verified working.

**Primary recommendation:** Write three pure functions in `src/lib/calculations.ts` — `calculatePersonSubtotals`, `calculateTipShares`, and `formatCurrency` — with co-located tests in `src/lib/calculations.test.ts`.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| TypeScript | ^5 (project) | Type-safe pure functions | Already in project; types for inputs/outputs already defined in `src/types/index.ts` |
| Vitest | ^4.0.18 (installed) | Unit testing | Configured in `vitest.config.ts`; smoke test passes; zero additional setup |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `Intl.NumberFormat` | Web/Node built-in | CLP currency formatting | Single place to control locale; no library needed |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `Intl.NumberFormat` built-in | `numeral.js`, `accounting.js`, `dinero.js` | Built-in covers all CLP formatting needs; zero bundle cost; Dinero would add safety but is heavy and unnecessary given integer-only storage |
| Plain integer math | `decimal.js`, `big.js` | Already storing as integers (pesos = cents for CLP); float libraries add weight with no benefit here |

**Installation:** No new packages needed. All required tooling is installed.

## Architecture Patterns

### Recommended Project Structure
```
src/
├── lib/
│   ├── calculations.ts        # Pure calculation utilities (Phase 1 output)
│   ├── calculations.test.ts   # Co-located Vitest tests
│   ├── supabase.ts            # Existing Supabase client
│   └── utils.ts               # Existing shadcn utils
├── types/
│   └── index.ts               # Existing: ItemWithAssignees, PersonTotal, BillSummary
└── test/
    └── setup.ts               # Existing test setup
```

### Pattern 1: Equal Split with Alphabetical Remainder

**What:** Split `price_cents * quantity` evenly among `assignees`. Because integer division floors, any remainder (at most `n - 1` cents) goes to the first person sorted alphabetically. This is deterministic and bias-free.

**When to use:** ASGN-03 — every time an item is assigned to multiple people.

**Example:**
```typescript
// Verified with Node.js 20 integer arithmetic
// price_cents=10, assignees=['Charlie','Alice','Bob'] → Alice: 4, Bob: 3, Charlie: 3

function splitItemAmongAssignees(
  price_cents: number,
  quantity: number,
  assignee_names: string[], // parallel to assignee_ids, sorted alphabetically
): number[] {
  const total = price_cents * quantity;
  const n = assignee_names.length;
  if (n === 0) return [];
  const base = Math.floor(total / n);
  const remainder = total % n;
  // Sort order determines remainder recipient; first alphabetically gets remainder
  return assignee_names.map((_, i) => (i === 0 ? base + remainder : base));
}
```

**Key constraint:** The caller must sort both `assignee_names` and `assignee_ids` together before calling, so the returned shares array aligns with sorted person IDs.

### Pattern 2: Proportional Tip with Last-Person Remainder

**What:** Distribute `tip_amount_cents` proportionally by each person's subtotal. Compute each person's floor share; assign the accumulated leftover to the last person (after sorting). This guarantees the sum of all tip shares equals `tip_amount_cents` exactly.

**When to use:** TIP-03 — tip distribution across all bill participants.

**Example:**
```typescript
// Verified: subtotals={alice:100, bob:200, charlie:50}, tipAmount=35
// → alice: 10, bob: 20, charlie: 5  (total: 35 ✓)

function distributeProportionalTip(
  personSubtotals: Map<string, number>, // person_id → subtotal_cents
  billSubtotal: number,
  tipAmount: number,
): Map<string, number> {
  if (billSubtotal === 0) return new Map([...personSubtotals.keys()].map(id => [id, 0]));
  const entries = [...personSubtotals.entries()];
  let distributed = 0;
  const result = new Map<string, number>();
  for (let i = 0; i < entries.length; i++) {
    const [id, subtotal] = entries[i];
    if (i === entries.length - 1) {
      // Last person absorbs accumulated rounding error
      result.set(id, tipAmount - distributed);
    } else {
      const share = Math.floor((subtotal / billSubtotal) * tipAmount);
      result.set(id, share);
      distributed += share;
    }
  }
  return result;
}
```

### Pattern 3: Single-Point Currency Formatter

**What:** One exported function, one locale constant. All components call `formatCurrency(cents)`. Changing locale or symbol requires editing one line.

**When to use:** CURR-02 — every currency display in the app.

**Example:**
```typescript
// Verified: new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(1500)
// → '$1.500'  (CLP uses periods as thousands separator, no decimals)

const LOCALE = 'es-CL';
const CURRENCY = 'CLP';

const formatter = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: CURRENCY,
  maximumFractionDigits: 0, // CLP has no fractional unit
});

export function formatCurrency(cents: number): string {
  return formatter.format(cents);
}
```

**Node.js/browser parity:** `Intl.NumberFormat` is available in all supported environments. Verified in Node.js 20 that `'es-CL'/'CLP'` produces `'$1.500'` for 1500.

### Pattern 4: Aggregate Subtotals Function

**What:** Walk a list of `ItemWithAssignees`, compute each person's share of each item, accumulate into a per-person map.

**When to use:** Entry point for the summary calculation (used by Phase 5 but defined here).

**Example:**
```typescript
// Input types already exist in src/types/index.ts
import type { ItemWithAssignees, Person, PersonTotal } from '@/types';

export function calculatePersonSubtotals(
  items: ItemWithAssignees[],
  people: Person[],
): PersonTotal[] {
  const totals = new Map<string, number>(people.map(p => [p.person_id, 0]));

  for (const item of items) {
    if (item.assignee_ids.length === 0) continue; // unassigned — skip
    const sorted = [...item.assignee_ids].sort(); // deterministic alphabetical sort by person_id
    const total = item.price_cents * (item.quantity ?? 1);
    const base = Math.floor(total / sorted.length);
    const remainder = total % sorted.length;
    sorted.forEach((id, i) => {
      totals.set(id, (totals.get(id) ?? 0) + base + (i === 0 ? remainder : 0));
    });
  }

  return people.map(person => ({
    person,
    total_cents: totals.get(person.person_id) ?? 0,
  }));
}
```

**Note on quantity:** The `items` DB type currently has no `quantity` column (added in Phase 3). The function uses `item.quantity ?? 1` so it works when called with enriched items in Phase 3 without requiring a change to this utility.

### Anti-Patterns to Avoid

- **Floating-point arithmetic:** Never do `price / 100` or use `toFixed`. Everything stays in integer cents. `Math.floor` is the only rounding operation.
- **Putting remainder on a random or fixed "first inserted" person:** The spec is "first alphabetically" — sort before distributing.
- **Global mutable formatter state:** `Intl.NumberFormat` is instantiated once at module level (not per call) for performance, but it is not mutated.
- **Importing calculation functions into React components directly with business logic inline:** All logic goes in `src/lib/calculations.ts`; components only call the exported functions.
- **Assuming `assignee_ids` is sorted:** It comes from the DB in insertion order. Always sort before distributing.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Currency formatting | Custom `formatPesos()` with string manipulation | `Intl.NumberFormat('es-CL', { currency: 'CLP' })` | Handles thousands separator (`.`), peso sign, zero decimals, locale rules automatically |
| Remainder-proof distribution | Ad-hoc rounding | Floor-first + assign-leftover-to-last/first pattern | Guarantees sum is exact; custom logic always has off-by-one bugs at edge cases like `n=1`, `total=0` |

**Key insight:** For integer money math, the floor-plus-remainder pattern is the standard industry approach. The only question is which person gets the remainder — the spec is explicit: alphabetically first for equal splits.

## Common Pitfalls

### Pitfall 1: Sorting by person_id vs person name

**What goes wrong:** ASGN-03 says "first person alphabetically" — this means alphabetically by person's `name`, not by `person_id` (a UUID). UUIDs sort differently from names.

**Why it happens:** `assignee_ids` is an array of UUIDs; sorting them lexicographically is not the same as sorting by name.

**How to avoid:** In `calculatePersonSubtotals`, sort by `person.name` — requires joining the `people` list to resolve names before sorting. Or: sort the people array by name first, then use that ordering for remainder assignment.

**Warning signs:** Tests pass for simple cases but fail when UUID sort order differs from name sort order (e.g., two people whose UUIDs put them in different order than their names).

### Pitfall 2: Bill subtotal of zero in tip calculation

**What goes wrong:** Division by zero in `(person_subtotal / bill_subtotal) × tip_amount` when bill has no items.

**Why it happens:** Edge case before any items are added.

**How to avoid:** Guard `if (billSubtotal === 0) return all zeros`.

**Warning signs:** `NaN` appearing in tip share output or in the summary.

### Pitfall 3: `quantity` field absent from current DB types

**What goes wrong:** `item.quantity` is `undefined` at runtime because the DB column doesn't exist yet (added Phase 3). Code that assumes it's a number will compute `price_cents * undefined = NaN`.

**Why it happens:** The DB `items` type (in `src/types/database.types.ts`) has no `quantity` field. The `Item` type therefore has no `quantity`.

**How to avoid:** Use `item.quantity ?? 1` in calculation functions. The calculation function should accept `quantity` as an explicit parameter (not reach into the item for it), or the `ItemWithAssignees` type extension should add `quantity?: number`.

**Warning signs:** NaN in subtotals; TypeScript will not catch this unless `quantity` is typed.

### Pitfall 4: Remainder logic reversal in tip distribution

**What goes wrong:** Using "first person" for tip remainder instead of "last person" causes the first alphabetical person to always get a penny more on both splits AND tips — potentially causing noticeable drift on large bills.

**Why it happens:** Copying the equal-split remainder logic into the proportional tip without thinking about which end absorbs the error.

**How to avoid:** For equal split: remainder to first alphabetically (matches spec). For proportional tip: no spec statement, but last-person strategy is more natural (others computed first, residual to last). Document the choice clearly.

### Pitfall 5: `Intl.NumberFormat` not being tree-shaken correctly

**What goes wrong:** In some bundler configurations, creating the formatter at module level causes issues with SSR (Next.js server components) if locale data is not available on the server.

**Why it happens:** Next.js App Router runs some code on the server (Node.js) and some in the browser.

**How to avoid:** `Intl.NumberFormat` is standard in Node.js 20+ with full ICU data (default in modern Node). Verify with `node -e "new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP'}).format(1500)"` — confirmed working in this environment (`$1.500`).

## Code Examples

Verified patterns from local Node.js execution:

### CLP Formatting
```typescript
// Verified: node -e "new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP'}).format(1500)"
// Output: '$1.500'
const formatter = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
});
export function formatCurrency(cents: number): string {
  return formatter.format(cents);
}
```

### Equal Split (verified arithmetic)
```typescript
// price_cents=10, assignees=['Charlie','Alice','Bob']
// sorted=['Alice','Bob','Charlie']
// base=3, remainder=1 → Alice gets 4, Bob gets 3, Charlie gets 3 (total=10 ✓)
const sorted = [...assigneeNames].sort((a, b) => a.localeCompare(b));
const base = Math.floor(total / sorted.length);
const remainder = total % sorted.length;
// index 0 (Alice) gets base + remainder
```

### Proportional Tip (verified arithmetic)
```typescript
// subtotals: alice=100, bob=200, charlie=50; billSubtotal=350; tipAmount=35
// alice: floor(100/350*35)=10, bob: floor(200/350*35)=20, charlie: 35-(10+20)=5
// total: 35 ✓
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Float arithmetic with `toFixed(2)` | Integer cents, `Math.floor`, no decimals | Standard for CLP (no fractional unit) | Eliminates floating-point drift; enables exact remainder handling |
| `moment.js` / custom i18n | `Intl.NumberFormat` (built-in) | Widely adopted ~2020+ | Zero bundle cost, browser/Node parity |

**Deprecated/outdated:**
- `accounting.js` / `numeral.js`: Unnecessary; `Intl.NumberFormat` is now universally available and sufficient.
- Float price storage: Project already uses `price_cents integer` in DB — maintain this throughout.

## Open Questions

1. **Should `calculatePersonSubtotals` accept `quantity` as part of `ItemWithAssignees` or as a separate parallel array?**
   - What we know: `ItemWithAssignees` extends `Item`; `Item` DB type has no `quantity` column yet
   - What's unclear: Whether to add `quantity?: number` to `ItemWithAssignees` in Phase 1, or wait for Phase 3 to add it alongside the DB column
   - Recommendation: Add `quantity?: number` to `ItemWithAssignees` in Phase 1 with `?? 1` default. This is forward-compatible and makes the calculation function correct immediately.

2. **Remainder in tip distribution: first or last person?**
   - What we know: ASGN-03 specifies "first alphabetically" for equal item splits; TIP-03 is silent on tip remainder
   - What's unclear: No explicit spec statement for tip remainder recipient
   - Recommendation: Use last-person for tip remainder (standard "compute all, residual to last" pattern). Document this decision.

## Sources

### Primary (HIGH confidence)
- Node.js runtime verification — `Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' })` format output confirmed locally (`$1.500`)
- Integer arithmetic verification — equal split and proportional tip math verified with Node.js scripts
- `src/types/index.ts` — existing `ItemWithAssignees`, `PersonTotal`, `BillSummary` types read directly
- `src/types/database.types.ts` — DB schema types confirmed (no `quantity` on items)
- `supabase/schemas/01_tables.sql` — confirmed `price_cents integer` storage
- `vitest.config.ts` + smoke test run — confirmed Vitest 4.0.18 working with jsdom environment

### Secondary (MEDIUM confidence)
- `package.json` — confirmed installed versions: Vitest ^4.0.18, TypeScript ^5, Next.js 16.1.6
- REQUIREMENTS.md + ROADMAP.md — requirements text for ASGN-03, TIP-03, CURR-02 read directly

### Tertiary (LOW confidence)
- None — all findings verified from project files or local runtime execution

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all tools installed, smoke test passes, versions confirmed from package.json
- Architecture: HIGH — types already exist, file placement follows CLAUDE.md conventions (`src/lib/`), pattern math verified locally
- Pitfalls: HIGH — quantity/DB mismatch confirmed by reading schema; float/zero-division risks are well-understood; Intl.NumberFormat confirmed working in local Node

**Research date:** 2026-02-24
**Valid until:** 2026-03-24 (stable domain — pure math + Node built-ins; 30 day window is conservative)
