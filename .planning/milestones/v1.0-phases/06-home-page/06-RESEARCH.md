# Phase 6: Home Page - Research

**Researched:** 2026-03-02
**Domain:** Next.js App Router — Server/Client Component composition, Supabase data fetching, date formatting
**Confidence:** HIGH

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Bill list presentation**
- Simple list layout (not cards or table) — consistent with the app's minimal zinc palette
- Each row shows: bill name and creation date
- Bills ordered by most recently created first
- No item count, person count, or totals — name and date are sufficient at a glance

**Create CTA design**
- Keep the existing "type a name → create" form pattern (already implemented and working)
- CTA lives alongside the bill list — form or button at the top of the page
- After creation, navigate to `/bills/:share_token/edit` (same as current behavior)

**Empty state**
- Simple inline message: no illustration needed
- Something like "No bills yet — create your first one above"
- No suggested actions beyond the existing create form

**Recency scope**
- Show all bills, ordered by `created_at` descending
- No pagination or "load more" for MVP — bill counts will be small

**Server vs client**
- Home page should be a Server Component (fetch bills server-side)
- Extract a small Client Component only for the create form (requires `useState` / `useRouter`)

### Claude's Discretion
- Exact date formatting style (e.g., "Feb 28" vs "2026-02-28" vs "3 days ago")
- Precise spacing and typography for the bill list rows
- Whether to extract the create form into a separate component or keep it inline

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| BILL-02 | User can view a list of recent bills on the home page | `listBills()` action returns `Bill[]` ordered by `created_at` desc; Server Component fetches at page render; bill rows link to `/bills/:share_token/edit` |
</phase_requirements>

## Summary

Phase 6 is a refactor of the existing `src/app/page.tsx` from a single-purpose create form (Client Component) into a richer home page that lists all bills and lets users create new ones. The core pattern is a Server Component at the page level that fetches bill data server-side, with a small Client Component (`CreateBillForm`) extracted for interactivity (`useState` / `useRouter`).

The critical implementation insight is that the current `page.tsx` is marked `'use client'` and does a single job. Converting it to a Server Component means the file can `await listBills()` directly, render the bill list as pure JSX, and then drop in a `<CreateBillForm />` client island. No new libraries are needed — the project already has everything required (`@supabase/supabase-js`, Next.js 16, Tailwind, `Link` from next/navigation).

Date formatting uses the native `Intl.DateTimeFormat` API consistent with how the project already handles `Intl.NumberFormat` in `src/utils/calculations.ts`. No `date-fns` or similar packages are installed or needed.

**Primary recommendation:** Refactor `page.tsx` to a Server Component, add `listBills()` to `src/actions/bill.ts`, and extract `CreateBillForm` as a `'use client'` component in `src/components/CreateBillForm.tsx`.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js (App Router) | 16.1.6 | Server Components, routing, data fetching | Already in project; Server Components are the default in App Router |
| @supabase/supabase-js | ^2.97.0 | Database queries from server actions | Already in project; established pattern |
| Tailwind CSS | ^4 | Styling | Already in project; zinc palette established |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| next/navigation Link | (built-in) | Client-side navigation for bill list items | Every bill row links to `/bills/:share_token/edit` |
| Intl.DateTimeFormat | (native) | Date formatting for created_at timestamps | No date library installed; consistent with Intl.NumberFormat pattern already in project |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Intl.DateTimeFormat | date-fns | date-fns not installed; native API sufficient for simple display; adding a dependency is unnecessary |
| Extracted CreateBillForm component | Inline 'use client' in page.tsx | You cannot mix top-level 'use client' with async Server Component functions; extraction is required |

**Installation:** No new packages needed. All dependencies already present.

## Architecture Patterns

### Recommended Project Structure

```
src/
├── actions/
│   └── bill.ts          # add listBills() here — follows existing pattern
├── components/
│   └── CreateBillForm.tsx  # new 'use client' component for the create form
└── app/
    └── page.tsx          # refactored to async Server Component
```

### Pattern 1: Server Component Home Page with Client Island

**What:** `page.tsx` becomes an `async` function (no `'use client'`). It calls `await listBills()` at the top, renders a bill list as static JSX, and renders `<CreateBillForm />` — a client component — as a child.

**When to use:** Whenever the page fetches data at render time but contains one interactive form. Server Component handles data; client component handles interactivity.

**Example:**
```typescript
// src/app/page.tsx
import Link from 'next/link';
import { listBills } from '@/actions/bill';
import CreateBillForm from '@/components/CreateBillForm';

export default async function Home() {
  const result = await listBills();
  const bills = result.ok ? result.data : [];

  return (
    <div className="min-h-screen bg-zinc-50 px-4 py-8">
      <div className="mx-auto max-w-md space-y-6">
        <h1 className="text-2xl font-semibold text-zinc-900">Bill Splitter</h1>

        {/* Create form — client island */}
        <CreateBillForm />

        {/* Bill list — server-rendered */}
        <div>
          {bills.length === 0 ? (
            <p className="text-sm text-zinc-500">No bills yet — create your first one above.</p>
          ) : (
            <ul className="space-y-2">
              {bills.map((bill) => (
                <li key={bill.bill_id}>
                  <Link href={`/bills/${bill.share_token}/edit`}>
                    {/* bill name + date */}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
```

### Pattern 2: listBills() Server Action

**What:** A new exported function in `src/actions/bill.ts` that queries all bills ordered by `created_at` descending.

**When to use:** Server action pattern — `'use server'` module, returns `ActionResult<Bill[]>`.

**Example:**
```typescript
// src/actions/bill.ts — add this function
export async function listBills(): Promise<ActionResult<Bill[]>> {
  try {
    const { data, error } = await supabase
      .from('bills')
      .select()
      .order('created_at', { ascending: false });

    if (error) {
      return { ok: false, error: error.message };
    }

    return { ok: true, data: data ?? [] };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Unknown error' };
  }
}
```

### Pattern 3: Date Formatting with Intl.DateTimeFormat

**What:** Format `created_at` (ISO string from Supabase) for display. Use native `Intl.DateTimeFormat` — consistent with the project's existing Intl usage.

**When to use:** Any time a `Bill.created_at` string needs to be displayed to the user.

**Example:**
```typescript
// Recommended: "Mar 2" style — short, readable, no year noise for recent bills
const formatBillDate = (createdAt: string): string => {
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(
    new Date(createdAt)
  );
};
```

Note: Claude's discretion covers whether to include year, use relative time, etc. The "Mar 2" style is recommended as readable without being verbose.

### Pattern 4: CreateBillForm as Extracted Client Component

**What:** Move the existing form logic from `page.tsx` into `src/components/CreateBillForm.tsx`. The code is already written — this is a mechanical extraction.

**When to use:** Required because `page.tsx` must be a Server Component (`async`). Server Components cannot have `useState`/`useRouter`.

**Example:**
```typescript
// src/components/CreateBillForm.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createBill } from '@/actions/bill';

export default function CreateBillForm() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim()) { setError('Bill name is required'); return; }
    setError('');
    setLoading(true);
    const result = await createBill(name.trim());
    if (result.ok) {
      router.push('/bills/' + result.data.share_token + '/edit');
    } else {
      setError(result.error);
      setLoading(false);
    }
  }

  // render form JSX (same as existing page.tsx form block)
}
```

### Anti-Patterns to Avoid

- **Keeping `'use client'` on `page.tsx`:** If `page.tsx` stays as a Client Component, `await listBills()` won't work at the top level. The async Server Component pattern is the correct approach.
- **Calling `listBills()` inside a `useEffect`:** Creates a waterfall (page renders, then effect fires, then data loads). Server Component pattern fetches before first render.
- **Adding `revalidatePath('/')` inside `createBill`:** The project convention (per STATE.md decision [02-02]) is "pure data-access server actions: no revalidatePath/redirect in bill-actions.ts". After creation, `router.push` handles navigation; the next visit to `/` will re-render the Server Component fresh.
- **Hardcoding locale for date formatting:** Use `'en'` locale or better, make it a configurable constant. The project already has `LOCALE`/`CURRENCY` constants in calculations.ts.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Date formatting | Custom date string parser | `Intl.DateTimeFormat` (native) | Handles timezone, locale, edge cases automatically |
| Ordered DB query | In-memory sort after fetching all bills | `.order('created_at', { ascending: false })` in Supabase query | DB-level ordering is efficient and correct |
| Client-side bill list hydration | `useEffect` + fetch | Server Component `await listBills()` | Simpler, faster, no loading flash |

**Key insight:** The hardest part of this phase is the architectural shift (Client Component → Server Component with extracted client island), not the data fetching itself. The Supabase query is trivial.

## Common Pitfalls

### Pitfall 1: Forgetting to Remove `'use client'` from page.tsx

**What goes wrong:** The file compiles, but the async Server Component pattern is silently broken — React treats it as a client component, `await` at top level won't work.

**Why it happens:** Easy to forget when refactoring. The old file starts with `'use client'`.

**How to avoid:** Confirm `page.tsx` has NO `'use client'` directive after refactoring. The `async` keyword on the default function is the signal it's a Server Component.

**Warning signs:** TypeScript error "cannot use await in a non-async function" — but this may not appear if the directive is still present.

### Pitfall 2: Date Timezone Mismatch

**What goes wrong:** `new Date('2026-03-02T03:38:21.937Z')` displays as "Mar 1" in local time zones west of UTC.

**Why it happens:** `created_at` from Supabase is UTC ISO string. `Date` constructor parses it as UTC, but `Intl.DateTimeFormat` without a `timeZone` option renders in the browser's local timezone.

**How to avoid:** Since the home page is a Server Component, date formatting runs on the server (UTC timezone). Choose: either format on server (consistent, UTC), or pass the raw string to the client and format there. For simplicity, formatting server-side is fine — display is "close enough" for MVP.

**Warning signs:** Dates display one day behind what you expect, especially near midnight UTC.

### Pitfall 3: Empty `data` Array from Supabase on First Run

**What goes wrong:** If no bills exist, `supabase.select()` returns `data: []` (not null), but error-path code might accidentally treat it as an error.

**Why it happens:** Supabase returns `data: []` for zero-row results — different from the PGRST116 "no rows" error that `.single()` raises. `.select()` (without `.single()`) never raises PGRST116.

**How to avoid:** Use `data ?? []` as the fallback in `listBills()`. The existing pattern in the project handles this correctly.

**Warning signs:** Empty list treated as error state; "No bills yet" message never appears.

### Pitfall 4: Stale Bill List After Creating a New Bill

**What goes wrong:** User creates a bill, gets redirected to the edit page, hits "back" — the home page shows the old list without the new bill.

**Why it happens:** Next.js App Router caches Server Component renders. After `router.push`, hitting back navigates to the cached version.

**How to avoid:** For MVP this is acceptable behavior — the user can refresh. If needed, `router.refresh()` before `router.push()` in CreateBillForm would bust the cache. However, given the phase scope (no explicit requirement for cache-busting), leave it as-is.

**Warning signs:** Users report "new bill not showing on home page when I go back."

## Code Examples

Verified patterns from official sources:

### Supabase Ordered Select (no `.single()`)
```typescript
// Pattern: multi-row fetch with ordering — no PGRST116 risk
const { data, error } = await supabase
  .from('bills')
  .select()
  .order('created_at', { ascending: false });
// data is Bill[] | null — use data ?? [] for safety
```

### Next.js Link for Bill Rows
```typescript
// From Next.js App Router docs — Link is the standard navigation primitive
import Link from 'next/link';

<Link
  href={`/bills/${bill.share_token}/edit`}
  className="flex items-center justify-between py-2 text-sm text-zinc-900 hover:text-zinc-700"
>
  <span>{bill.name}</span>
  <span className="text-zinc-500">{formatBillDate(bill.created_at)}</span>
</Link>
```

### Intl.DateTimeFormat for Bill Dates
```typescript
// Native — no dependency needed. Consistent with Intl.NumberFormat in calculations.ts
const formatBillDate = (createdAt: string): string =>
  new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(
    new Date(createdAt)
  );
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Pages Router `getServerSideProps` | App Router async Server Component | Next.js 13+ | Data fetching is co-located with component, no prop drilling |
| `'use client'` on full page with useEffect for data | Server Component + client island for interactive parts | App Router default pattern | Faster first render, no loading flash for static content |

**Deprecated/outdated:**
- `getServerSideProps` / `getStaticProps`: These are Pages Router patterns. This project uses App Router — fetch data directly in async Server Components.
- Full Client Component pages for data + interactivity: Use client components only for the interactive parts; hoist data fetching to server.

## Open Questions

1. **Date formatting style (Claude's Discretion)**
   - What we know: `created_at` is a UTC ISO string; no date library installed; `Intl.DateTimeFormat` is available
   - What's unclear: User preference between "Mar 2", "2026-03-02", or "3 days ago" style
   - Recommendation: Use "Mar 2" format (`{ month: 'short', day: 'numeric' }`) — readable, compact, no year noise for recent bills; include year (`{ year: 'numeric', month: 'short', day: 'numeric' }`) for bills older than current year if needed, but skip for MVP

2. **CreateBillForm placement (Claude's Discretion)**
   - What we know: CTA lives alongside the bill list; form or button at the top
   - What's unclear: Whether to put form above or below the heading; whether to extract to separate component file or keep inline in page.tsx
   - Recommendation: Extract to `src/components/CreateBillForm.tsx` — keeps `page.tsx` clean; consistent with `CopyButton`, `ItemList`, `PeopleSection` extraction pattern

## Sources

### Primary (HIGH confidence)
- Codebase inspection: `src/actions/bill.ts`, `src/app/page.tsx`, `src/types/index.ts`, `src/types/database.types.ts`, `package.json` — confirmed existing patterns, types, and dependencies
- `src/utils/calculations.ts` pattern (Intl.NumberFormat) — confirmed native Intl API is the project convention
- `.planning/STATE.md` decisions log — confirmed [02-02] "pure data-access server actions: no revalidatePath/redirect" rule

### Secondary (MEDIUM confidence)
- Next.js 16 App Router documentation patterns — async Server Components and client islands are the established App Router paradigm; verified through codebase evidence (summary page uses async Server Component pattern correctly in `src/app/bills/[share_token]/page.tsx`)
- Supabase JS v2 `.order()` API — confirmed via existing `.select()` + `.single()` usage; `.order()` is a standard chainable method

### Tertiary (LOW confidence)
- Date timezone behavior for server-side Intl.DateTimeFormat — documented behavior but not explicitly tested in this project

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all libraries already in project; no new dependencies
- Architecture: HIGH — Server Component + client island pattern is demonstrated by existing `src/app/bills/[share_token]/page.tsx` (summary page)
- Pitfalls: MEDIUM — timezone pitfall is known behavior, not project-specific; other pitfalls verified from code inspection

**Research date:** 2026-03-02
**Valid until:** 2026-04-02 (stable stack — Next.js, Supabase, Tailwind; 30-day validity)
