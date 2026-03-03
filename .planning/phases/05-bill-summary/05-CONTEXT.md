# Phase 5: Bill Summary - Context

**Gathered:** 2026-03-01
**Status:** Ready for planning

<domain>
## Phase Boundary

Display per-person totals (subtotal, tip share, and grand total) in a read-only summary accessible to anyone with the share link. Item editing and assignment are out of scope — that belongs to the edit page.

</domain>

<decisions>
## Implementation Decisions

### Per-person layout
- Full breakdown per person: subtotal, tip share, and total shown as separate labeled lines (not collapsed into a single total)
- Each person's section should be scannable — clear labels for each figure

### Summary route
- Summary lives at `/bills/[share_token]` (bare base route, no path suffix)
- The edit page remains at `/bills/[share_token]/edit`
- This makes the share link clean and natural — the URL people share goes straight to the read-only summary

### Navigation & share link
- Edit page has a "View Summary" button that navigates to `/bills/[share_token]`
- Copy-link button appears on **both** the edit page and the summary page
- Copy link copies the summary URL (`/bills/[share_token]`)

### Unassigned items handling
- If some items have no assignees, show a warning banner on the summary page (e.g. "Some items are unassigned — totals may be incomplete")
- Do NOT block access to the summary — show what we can
- The existing unassigned warning on the edit page stays as-is

### Claude's Discretion
- Exact visual design of each person's breakdown section (card vs divider-separated rows)
- Positioning of the copy-link button (header area, footer, sticky bar)
- Clipboard copy feedback (toast, inline text change, etc.)
- Whether the summary page shows bill name and tip percentage as context

</decisions>

<specifics>
## Specific Ideas

- No specific design references mentioned — open to standard approaches consistent with existing zinc palette style
- The summary must work without authentication (share_token is the only access gate, same as existing `getBillByShareToken`)

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `calculatePersonSubtotals(items, people)` in `src/utils/calculations.ts` — returns `PersonTotal[]` with each person's item-based subtotal
- `calculateTipShares(personSubtotals, billSubtotal, tipAmount)` in `src/utils/calculations.ts` — returns each person's proportional tip share
- `formatCurrency(cents)` in `src/utils/calculations.ts` — formats integer cents as CLP (locale-aware, no decimals)
- `BillSummary` type already defined in `src/types/index.ts` — has `bill`, `people`, `items`, `totals`, `has_unassigned_items`
- `PersonTotal` type in `src/types/index.ts` — `{ person: Person; total_cents: number }`
- `getBillByShareToken(shareToken)` in `src/actions/bill.ts` — fetches bill without auth check, same pattern for read-only access

### Established Patterns
- Route structure: `/bills/[share_token]/edit/page.tsx` → summary goes at `/bills/[share_token]/page.tsx`
- Visual style: zinc palette (`bg-zinc-50` page, white cards, `border-zinc-200`, `rounded`, `max-w-2xl` centered layout)
- No shadcn/ui component wrappers used — components are hand-crafted Tailwind
- Server actions return `ActionResult<T>` (`{ ok: true; data } | { ok: false; error }`)

### Integration Points
- Edit page (`/bills/[share_token]/edit/page.tsx`) needs a "View Summary" button linking to `/bills/[share_token]`
- Edit page already has `hasUnassignedItems` state — can use it to show a contextual note near the "View Summary" button
- Summary page fetches bill by share_token (same as edit page) — then fetches items with assignees and people, runs calculation utilities

</code_context>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 05-bill-summary*
*Context gathered: 2026-03-01*
