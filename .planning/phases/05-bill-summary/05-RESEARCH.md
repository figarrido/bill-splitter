# Phase 5: Bill Summary - Research

**Researched:** 2026-03-01
**Domain:** Next.js 16 Server Components, Clipboard API, read-only summary rendering
**Confidence:** HIGH

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Per-person layout**
- Full breakdown per person: subtotal, tip share, and total shown as separate labeled lines (not collapsed into a single total)
- Each person's section should be scannable — clear labels for each figure

**Summary route**
- Summary lives at `/bills/[share_token]` (bare base route, no path suffix)
- The edit page remains at `/bills/[share_token]/edit`
- This makes the share link clean and natural — the URL people share goes straight to the read-only summary

**Navigation & share link**
- Edit page has a "View Summary" button that navigates to `/bills/[share_token]`
- Copy-link button appears on **both** the edit page and the summary page
- Copy link copies the summary URL (`/bills/[share_token]`)

**Unassigned items handling**
- If some items have no assignees, show a warning banner on the summary page (e.g. "Some items are unassigned — totals may be incomplete")
- Do NOT block access to the summary — show what we can
- The existing unassigned warning on the edit page stays as-is

### Claude's Discretion

- Exact visual design of each person's breakdown section (card vs divider-separated rows)
- Positioning of the copy-link button (header area, footer, sticky bar)
- Clipboard copy feedback (toast, inline text change, etc.)
- Whether the summary page shows bill name and tip percentage as context

### Deferred Ideas (OUT OF SCOPE)

None — discussion stayed within phase scope.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| SUMM-01 | Bill summary shows each participant's subtotal, tip share, and total owed | `calculatePersonSubtotals` + `calculateTipShares` already exist; async server component fetches all data and renders read-only breakdown per person |
| SUMM-02 | User can copy a shareable read-only link to the bill summary | `navigator.clipboard.writeText()` in a `'use client'` CopyButton component; copies `window.location.origin + '/bills/' + shareToken` |
| SUMM-03 | Summary link is accessible without authentication (anyone with the URL can view) | `getBillByShareToken` has no auth check; async Server Component page fetches data without session; no middleware blocking needed |
</phase_requirements>

---

## Summary

Phase 5 is a read-only data-rendering phase. All calculation logic (`calculatePersonSubtotals`, `calculateTipShares`, `formatCurrency`) is already implemented and tested in Phase 1. The `BillSummary` type is already defined. The only new code needed is: (1) a new async Server Component page at `src/app/bills/[share_token]/page.tsx` that fetches data and runs calculations server-side, (2) a small `'use client'` CopyButton component for the clipboard interaction, and (3) a "View Summary" link added to the edit page.

The summary page can be a pure async Server Component because it has no interactive state — all data is fetched and computed at render time. The only client-side interaction (copying a link) is isolated in a minimal CopyButton that uses the Clipboard API. This keeps the page lightweight and renders well without JavaScript.

No new libraries are needed. No schema changes are needed. No new server actions are needed beyond potentially a new `getSummaryByShareToken` action that composes existing Supabase queries and calculation utilities. The share link is the existing `share_token`-based URL that already works without authentication.

**Primary recommendation:** Implement as an async Server Component page that calls existing utilities; extract only the CopyButton as `'use client'` for Clipboard API access.

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js App Router | 16.1.6 | Async Server Component page, `notFound()` | Already in use; async params pattern verified against official docs |
| React | 19.2.3 | Client Component CopyButton with `useState` for feedback | Already in use; minimal client island |
| Tailwind CSS | 4.x | Styling summary layout | Established project style (zinc palette) |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| lucide-react | 0.575.0 | Copy icon (and optionally a Check icon for feedback) | Already used for X, Minus, Plus, Trash2 icons in existing components |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Async Server Component | Client Component with `useEffect` fetch (like edit page) | Server Component is simpler for read-only data; no loading state needed; better for SEO; use client only when unavoidable |
| `navigator.clipboard.writeText` | `document.execCommand('copy')` | `execCommand` is deprecated; writeText is widely available since March 2020 and supported on all modern browsers |
| Inline copy feedback state | External toast library | For one button, inline state change (text swap) is simpler and avoids adding a dependency |

**Installation:**
```bash
# No new packages needed — all required libraries already installed
```

---

## Architecture Patterns

### Recommended Project Structure

```
src/
├── app/
│   └── bills/
│       └── [share_token]/
│           ├── page.tsx           # NEW: async Server Component — bill summary
│           ├── not-found.tsx      # NEW: 404 for invalid share tokens (same as edit/)
│           └── edit/
│               ├── page.tsx       # MODIFY: add "View Summary" button + copy-link
│               └── not-found.tsx  # existing
├── actions/
│   └── person.ts                  # MODIFY or ADD: getSummaryByShareToken (composes queries + calculations)
└── components/
    └── CopyButton.tsx             # NEW: 'use client' clipboard component
```

### Pattern 1: Async Server Component Page with notFound()

**What:** The summary page is a top-level async Server Component. It awaits params, fetches data via server actions, runs calculations, and renders markup. If the share_token is invalid, it calls `notFound()`.

**When to use:** Whenever a page is read-only and all data can be fetched at render time with no client state.

**Example:**
```typescript
// Source: https://nextjs.org/docs/app/api-reference/file-conventions/dynamic-routes
// Source: https://nextjs.org/docs/app/api-reference/functions/not-found
import { notFound } from 'next/navigation';
import { getBillByShareToken } from '@/actions/bill';
import { getItemsWithAssigneesByBillId } from '@/actions/person';
import { getPeopleByBillId } from '@/actions/person';
import { calculatePersonSubtotals, calculateTipShares, formatCurrency } from '@/utils/calculations';

interface SummaryPageProps {
  params: Promise<{ share_token: string }>;
}

export default async function SummaryPage({ params }: SummaryPageProps) {
  const { share_token } = await params;

  const billResult = await getBillByShareToken(share_token);
  if (!billResult.ok) {
    notFound();
  }
  const bill = billResult.data;

  // Fetch people and items with assignees in parallel
  const [peopleResult, itemsResult] = await Promise.all([
    getPeopleByBillId(bill.bill_id),
    getItemsWithAssigneesByBillId(bill.bill_id),
  ]);

  if (!peopleResult.ok || !itemsResult.ok) {
    notFound();
  }

  const people = peopleResult.data;
  const items = itemsResult.data;

  const tipAmount = Math.round((bill.tip_percentage / 100) * items.reduce(
    (sum, i) => sum + i.price_cents * (i.quantity ?? 1), 0
  ));
  const billSubtotal = items.reduce((sum, i) => sum + i.price_cents * (i.quantity ?? 1), 0);

  const personSubtotals = calculatePersonSubtotals(items, people);
  const tipShares = calculateTipShares(personSubtotals, billSubtotal, tipAmount);
  const hasUnassignedItems = items.some((i) => i.assignee_ids.length === 0);

  return (
    <div className="min-h-screen bg-zinc-50">
      <div className="mx-auto max-w-2xl px-4 py-8">
        {/* render summary here */}
      </div>
    </div>
  );
}
```

### Pattern 2: Minimal 'use client' CopyButton

**What:** A single small client component responsible only for reading `window.location.href` (or accepting a URL prop), calling `navigator.clipboard.writeText()`, and showing brief feedback.

**When to use:** When one small piece of an otherwise server-rendered page needs browser APIs.

**Example:**
```typescript
// Source: https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText
'use client';

import { useState } from 'react';
import { Copy, Check } from 'lucide-react';

interface CopyButtonProps {
  url: string;
}

export default function CopyButton({ url }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => { setCopied(false); }, 2000);
    } catch {
      // Fallback: silently fail or show error
    }
  }

  return (
    <button
      type="button"
      onClick={() => { void handleCopy(); }}
      className="flex items-center gap-1.5 rounded border border-zinc-300 bg-white px-3 py-1.5 text-sm text-zinc-700 hover:bg-zinc-50"
    >
      {copied ? <Check size={14} /> : <Copy size={14} />}
      {copied ? 'Copied!' : 'Copy link'}
    </button>
  );
}
```

### Pattern 3: Parallel Data Fetching in Server Components

**What:** Use `Promise.all()` to fetch people and items concurrently, reducing total latency.

**When to use:** Whenever two or more independent data fetches are needed in a single server component.

**Example:**
```typescript
// Both fetches are independent — run in parallel
const [peopleResult, itemsResult] = await Promise.all([
  getPeopleByBillId(bill.bill_id),
  getItemsWithAssigneesByBillId(bill.bill_id),
]);
```

### Pattern 4: Deriving the Shareable URL Server-Side

**What:** The summary page passes the full share URL as a string prop to CopyButton. The server constructs the URL from the share_token; the client component doesn't need to inspect `window.location`.

**When to use:** When the URL is deterministic and known at render time — cleaner than reading `window.location` in the client.

**Example:**
```typescript
// In the Server Component:
const summaryUrl = `${process.env.NEXT_PUBLIC_BASE_URL ?? ''}/bills/${share_token}`;
// Pass as prop:
<CopyButton url={summaryUrl} />
```

**Note on NEXT_PUBLIC_BASE_URL:** If this env var is not set, `window.location.origin` in the client is an equally valid fallback. The CopyButton can accept an optional `url` prop and fall back to `window.location.href` if not provided.

### Anti-Patterns to Avoid

- **Making the whole page 'use client'**: The edit page does this because it has interactive mutation state. The summary page is read-only — an async Server Component is simpler, renders without JS, and avoids loading state boilerplate.
- **Fetching data inside the CopyButton**: CopyButton should only handle clipboard interaction. Data fetching belongs in the Server Component.
- **Calculating totals inside a useEffect**: Calculation utilities are pure functions — compute them synchronously during server rendering, not in client effects.
- **Duplicating `getItemsWithAssigneesByBillId` logic**: This function already exists in `src/actions/person.ts`. Use it directly.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Per-person subtotals | Custom splitting logic | `calculatePersonSubtotals(items, people)` in `src/utils/calculations.ts` | Already handles edge cases: empty assignees, integer remainder, alphabetical sort |
| Tip distribution | Custom proportional math | `calculateTipShares(personSubtotals, billSubtotal, tipAmount)` in `src/utils/calculations.ts` | Last-person absorbs rounding error so sum exactly equals tipAmount |
| Currency formatting | `new Intl.NumberFormat(...)` inline | `formatCurrency(cents)` in `src/utils/calculations.ts` | Single config point; locale/currency abstracted |
| Copying to clipboard | `document.execCommand('copy')` | `navigator.clipboard.writeText()` | execCommand is deprecated; writeText is baseline-available since 2020 |
| Items-with-assignees fetch | Manual join of items + item_people | `getItemsWithAssigneesByBillId(billId)` in `src/actions/person.ts` | Already handles two-query join, returns `ItemWithAssignees[]` |

**Key insight:** The heavy lifting for this phase was already done in Phases 1 and 4. Phase 5 is primarily composition: wire existing utilities together in a new page.

---

## Common Pitfalls

### Pitfall 1: Forgetting that params is a Promise in Next.js 15+

**What goes wrong:** Writing `{ params }: { params: { share_token: string } }` and accessing `params.share_token` directly causes a TypeScript error or runtime warning in Next.js 15/16.

**Why it happens:** Next.js 15 made params asynchronous to enable streaming optimizations. In Next.js 16 this is the standard — params is typed as `Promise<{ share_token: string }>`.

**How to avoid:** In Server Components, use `async function Page({ params })` and `const { share_token } = await params`. In Client Components, use `use(params)` from React.

**Warning signs:** TypeScript errors like "Property 'share_token' does not exist on type 'Promise<...>'"

### Pitfall 2: Calling navigator.clipboard in a Server Context

**What goes wrong:** Placing clipboard code in a Server Component or at module scope throws `ReferenceError: navigator is not defined`.

**Why it happens:** `navigator` is a browser API; Server Components execute in Node.js where it doesn't exist.

**How to avoid:** Always wrap `navigator.clipboard.writeText()` inside a `'use client'` component. The CopyButton must be a separate file with `'use client'` at the top.

**Warning signs:** Build error or runtime crash with "navigator is not defined"

### Pitfall 3: billSubtotal = 0 causes division by zero in tip calculation

**What goes wrong:** If a bill has no items (or all items have 0 price), `calculateTipShares` receives `billSubtotal === 0`. Without the guard, division by zero produces NaN.

**Why it happens:** Edge case: user navigates to summary of an empty bill.

**How to avoid:** `calculateTipShares` already guards for `billSubtotal === 0` and returns all zeros — verified in source. No additional guard needed.

**Warning signs:** NaN appearing in rendered totals

### Pitfall 4: Mixing tip calculation with subtotal calculation

**What goes wrong:** The `tipAmount` must be computed from `bill.tip_percentage` and the `billSubtotal` before calling `calculateTipShares`. Getting this wrong (e.g., using person subtotals as input to the tip percentage) produces incorrect per-person totals.

**Why it happens:** Two-step calculation: (1) `billSubtotal = sum(price_cents × quantity)`, (2) `tipAmount = Math.round(billSubtotal × tip_percentage / 100)`, (3) `calculateTipShares(personSubtotals, billSubtotal, tipAmount)`.

**How to avoid:** Follow the same calculation sequence as the edit page's footer display: subtotal first, then tip amount from subtotal, then proportional distribution.

**Warning signs:** Grand totals don't add up to bill total + tip

### Pitfall 5: CopyButton showing wrong URL on localhost vs production

**What goes wrong:** Hard-coding the origin or using `process.env.NEXT_PUBLIC_BASE_URL` without a fallback means local dev shows an empty string.

**Why it happens:** Environment variable may not be set in development.

**How to avoid:** In the CopyButton, use `window.location.origin` as a reliable fallback: the URL passed from the server is the canonical form, but if absent, reading from the browser object is safe and always correct.

**Warning signs:** Copied link is just `/bills/[token]` without domain

### Pitfall 6: Not placing not-found.tsx at the right segment level

**What goes wrong:** Using the `not-found.tsx` inside `edit/` for the summary page — the two pages are siblings, not nested. The summary page sits at `/bills/[share_token]/` and needs its own `not-found.tsx` at that level.

**Why it happens:** The existing `not-found.tsx` is at `src/app/bills/[share_token]/edit/not-found.tsx` — it only catches `notFound()` calls from the edit segment.

**How to avoid:** Create `src/app/bills/[share_token]/not-found.tsx` alongside the new `page.tsx`. Can be identical in content to the edit version (same "Bill not found" message).

---

## Code Examples

Verified patterns from official sources:

### Async Server Component with async params (Next.js 16)

```typescript
// Source: https://nextjs.org/docs/app/api-reference/file-conventions/dynamic-routes (verified 2026-02-27)
export default async function SummaryPage({
  params,
}: {
  params: Promise<{ share_token: string }>;
}) {
  const { share_token } = await params;
  // ... fetch data, call notFound() if not found
}
```

### notFound() in async Server Component

```typescript
// Source: https://nextjs.org/docs/app/api-reference/functions/not-found (verified 2026-02-27)
import { notFound } from 'next/navigation';

const result = await getBillByShareToken(share_token);
if (!result.ok) {
  notFound(); // throws — no return needed
}
```

### Clipboard writeText with copy feedback

```typescript
// Source: https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText
'use client';
import { useState } from 'react';

async function handleCopy(url: string, setCopied: (v: boolean) => void) {
  try {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => { setCopied(false); }, 2000);
  } catch {
    // Silent fail — user may have denied clipboard permission
  }
}
```

### Parallel data fetch in Server Component

```typescript
// Standard Promise.all pattern — reduces latency from sequential to parallel
const [peopleResult, itemsResult] = await Promise.all([
  getPeopleByBillId(bill.bill_id),
  getItemsWithAssigneesByBillId(bill.bill_id),
]);
```

### Per-person summary row rendering (conceptual)

```typescript
// Combines personSubtotals + tipShares into a single display structure
const rows = personSubtotals.map((pt, i) => ({
  person: pt.person,
  subtotal: pt.total_cents,
  tipShare: tipShares[i].total_cents,
  total: pt.total_cents + tipShares[i].total_cents,
}));
```

### Zinc palette summary card (consistent with existing style)

```tsx
// Matches existing: bg-zinc-50 page, white cards, border-zinc-200, max-w-2xl
<div className="rounded border border-zinc-200 bg-white p-4">
  <p className="font-medium text-zinc-900">{person.name}</p>
  <div className="mt-2 space-y-1 text-sm">
    <div className="flex justify-between text-zinc-600">
      <span>Subtotal</span>
      <span>{formatCurrency(subtotal)}</span>
    </div>
    <div className="flex justify-between text-zinc-600">
      <span>Tip share</span>
      <span>{formatCurrency(tipShare)}</span>
    </div>
    <div className="flex justify-between font-semibold text-zinc-900">
      <span>Total</span>
      <span>{formatCurrency(total)}</span>
    </div>
  </div>
</div>
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Sync params in page components | `params` is `Promise<{...}>`, must `await` or use `use()` | Next.js 15 (Oct 2024) | Server Components use `await params`; Client Components use `use(params)` |
| `document.execCommand('copy')` | `navigator.clipboard.writeText()` | Clipboard API baseline since March 2020 | writeText returns a Promise, is more reliable, works in secure contexts |
| Client Component pages with useEffect fetch | Async Server Components for read-only data | Next.js 13 App Router | Server Components eliminate loading spinners, run with no client JS |

**Deprecated/outdated:**
- `document.execCommand('copy')`: Deprecated in all modern browsers; writeText is the standard.
- Sync params access: Deprecated in Next.js 15+; will be removed in a future major version.

---

## Open Questions

1. **NEXT_PUBLIC_BASE_URL environment variable**
   - What we know: The project has no explicit `.env.local` with this var visible in the codebase
   - What's unclear: Whether to pass the URL from the server or build it in the CopyButton from `window.location`
   - Recommendation: Pass `shareToken` as a prop to CopyButton and let it construct `window.location.origin + '/bills/' + shareToken` — avoids env var dependency entirely, always correct in all environments

2. **not-found.tsx placement for summary page**
   - What we know: `edit/not-found.tsx` exists; summary page lives at the parent segment level
   - What's unclear: Whether the global `app/not-found.tsx` catches the 404 or if a segment-level file is needed
   - Recommendation: Create `src/app/bills/[share_token]/not-found.tsx` — same content as the edit version — to ensure the 404 message is specific to bill-not-found rather than a generic 404

---

## Sources

### Primary (HIGH confidence)

- Next.js official docs (v16.1.6, lastUpdated 2026-02-27) — `notFound()` function, async params pattern for dynamic routes — verified both pages directly
- MDN Web Docs — `Clipboard.writeText()` — baseline available since March 2020, HTTPS required
- Project source code — `src/utils/calculations.ts`, `src/types/index.ts`, `src/actions/person.ts`, `src/actions/bill.ts`, `src/app/bills/[share_token]/edit/page.tsx` — read directly

### Secondary (MEDIUM confidence)

- WebSearch: Next.js 15 async params pattern — confirmed by official docs fetch
- WebSearch: Clipboard API in React — confirmed by MDN docs fetch

### Tertiary (LOW confidence)

- None

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — All libraries already in project; no new installs; verified versions in package.json
- Architecture: HIGH — Server Component + Client island pattern verified against Next.js 16 official docs; existing codebase patterns examined directly
- Pitfalls: HIGH — Async params gotcha verified via official docs; clipboard server-context issue verified; calculation edge cases read from source

**Research date:** 2026-03-01
**Valid until:** 2026-04-01 (stable Next.js APIs; Clipboard API is very stable)
