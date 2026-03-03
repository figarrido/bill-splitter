# Bill Splitter

## What This Is

A web app for splitting restaurant and bar bills by item. Users create a bill, add its line items with names, prices, and optional quantities, assign each item to one or more participants, set a tip percentage, and see exactly how much each person owes in a shareable read-only summary. Built for groups of friends where one person pays the full bill upfront.

## Core Value

The bill entry must feel effortless — keyboard-driven flow so fast that filling in 10 items feels no slower than reading the physical receipt.

## Requirements

### Validated

<!-- Shipped and confirmed valuable. All v1.0 requirements below. -->

- ✓ Tab key moves focus from item name to price field — v1.0
- ✓ Enter key submits current item row and opens a fresh empty row — v1.0
- ✓ Duplicate detection: same name + price → increments quantity instead of creating new row — v1.0
- ✓ Quantity field on each item (default 1, editable with +/- buttons and inline input) — v1.0
- ✓ Running subtotal and tip amount (in currency) always visible in sticky footer while editing — v1.0
- ✓ Tip field on the bill (percentage-based, default 10%, integer only) — v1.0
- ✓ Tip distributed proportionally to each person's subtotal — v1.0
- ✓ Add participants to a bill by name — v1.0
- ✓ Participant names unique within a bill (enforced client-side + DB unique index) — v1.0
- ✓ Remove participant from a bill — v1.0
- ✓ Assignment chip UI: toggle per item per participant — v1.0
- ✓ Items with no assignees flagged with orange dot and bill-level warning banner — v1.0
- ✓ Per-person totals: subtotal + proportional tip share displayed in clean summary — v1.0
- ✓ Bills stored in Supabase, accessible by URL via `share_token` — v1.0
- ✓ Shareable link for read-only summary view (no auth required) — v1.0
- ✓ CopyButton on edit and summary pages copies the correct summary URL — v1.0
- ✓ Home page listing recent bills (most-recent-first) with "Create Bill" form — v1.0
- ✓ Delete bill with confirmation, cascade-deletes items/people/assignments — v1.0
- ✓ CLP-first: whole-number price input, no decimals — v1.0
- ✓ Currency abstracted behind `formatCurrency` utility (LOCALE/CURRENCY constants) — v1.0
- ✓ Home navigation link on edit and summary pages — v1.0 (Phase 7)
- ✓ Enter key on item name field behaves identically to Enter on price field — v1.0 (Phase 7)

### Active

<!-- Current scope: v1.1 Item Breakdown in Summary -->

- [ ] Person cards in summary are collapsible — user can expand to see their assigned items
- [ ] Expanded view shows each item with full price and per-person share (e.g. $10,000 ÷ 2 = $5,000)
- [ ] Shared items display names of other assignees (e.g. "shared with Ana, Luis")

### Out of Scope

<!-- Explicit boundaries. -->

- Payer tracking (who paid the bill) — deferred to v2; v1 just shows totals owed
- Multiple payers / partial payment settlement — future version
- Custom split percentages — equal splits only in v1
- User authentication / accounts — share_token access control is sufficient for MVP
- Multiple currencies on one bill — single currency per bill; locale switching is one-line change
- Tax handling — tip covers the Chilean boleta use case; tax line deferred
- Offline mode / PWA — web-first, live Supabase connection required
- Real-time collaboration — one editor at a time; share link is read-only

## Context

**Current state (v1.0 shipped):**
- ~2,370 lines TypeScript in `src/` | 18 Vitest unit tests (calculation layer) | 114 git commits
- Tech stack: Next.js 15 App Router, TypeScript, Tailwind CSS, shadcn/ui, Supabase (PostgreSQL)
- Server actions pattern: pure data-access in `src/actions/`, no revalidatePath/redirect inside actions
- Integer-only monetary values (price_cents, tip_percentage) — zero floating-point throughout
- No authentication — public access via `share_token` UUID in URL is the sole access model
- Supabase client is untyped (no Database generic) — workaround: local interface types in person.ts

**Primary market:** Chile — CLP (no decimal places), 10% tip is the standard restaurant convention.

**Physical bill comparison:** The running subtotal visible during item entry lets the user verify their input matches the paper receipt before proceeding to assignment.

## Constraints

- **Tech stack**: Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, Supabase — locked in
- **Package manager**: pnpm — locked in
- **No auth in MVP**: Access control via `share_token` UUID in URLs
- **Rounding rule**: Integer division remainder in even splits goes to the first person alphabetically (deterministic)
- **Integer math only**: All monetary values in cents/minimum units; tip as whole percentage

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Prices as integers (cents) | Eliminates floating-point rounding errors in splits | ✓ Good — zero rounding bugs in v1.0 |
| No auth, share_token access | Reduces friction for v1; friends don't need accounts | ✓ Good — sufficient for MVP; shareable summary confirmed working |
| Tip proportional to subtotal | Fairest split — heavy eaters pay more tip | ✓ Good — ASGN-03 and TIP-03 both satisfied cleanly |
| Item deduplication by name+price | Speeds up entry for repeated items (e.g., 4× beer) | ✓ Good — case-insensitive trim+price match works well |
| CLP-first, extensible currency | Build for real use case now; LOCALE/CURRENCY constants = one-line change | ✓ Good — formatCurrency isolates locale concerns |
| Last-person absorbs tip rounding residual | Ensures sum(tip shares) === tipAmount exactly | ✓ Good — proven by 5 unit tests including awkward splits |
| Pure data-access server actions | No revalidatePath/redirect in actions — callers decide navigation | ✓ Good — clean separation used consistently across all phases |
| Integer quantity column (not null default 1) | Consistent with integer-only philosophy; preserves existing rows | ✓ Good — no nullable handling needed anywhere |
| Declarative schema + pnpm db:diff workflow | Schema-as-source-of-truth; migrations auto-generated | ✓ Good — 2 clean migrations applied without manual SQL |
| Page-level state coordinator for edit page | `edit/page.tsx` owns `people[]` and `bill`; threads to child components | ✓ Good — clear data flow, no prop drilling |
| setAssignees delete-then-insert (idempotent) | Replace-all semantics with no partial-state risk | ✓ Good — no consistency bugs found in verification |
| Home links before contextual nav links | Global (Home) before contextual (View Summary / Edit) | ✓ Good — clear visual hierarchy, Phase 7 |
| Enter on name input = Enter on price input | Identical handler — no bespoke logic needed | ✓ Good — guard for empty name already existed, Phase 7 |
| Phase 8 dead-code cleanup scope | Remove only confirmed dead code; pre-existing lint errors out of scope | ✓ Good — targeted, zero regressions |

## Current Milestone: v1.1 Item Breakdown in Summary

**Goal:** Surface per-item detail inside the read-only summary so each participant can see exactly what they're paying for.

**Target features:**
- Collapsible person cards (accordion) in summary view
- Per-item line showing full price + individual share
- Shared-item attribution (names of other assignees)

---
*Last updated: 2026-03-03 after v1.1 milestone start*
