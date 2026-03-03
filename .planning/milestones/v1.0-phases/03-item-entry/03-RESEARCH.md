# Phase 3: Item Entry - Research

**Researched:** 2026-02-28
**Domain:** React form state management, keyboard UX, Supabase CRUD, DB schema migration
**Confidence:** HIGH

## Summary

Phase 3 builds the core item entry experience inside the existing edit page (`/bills/[share_token]/edit/page.tsx`), which is already a `'use client'` component. All eight item requirements plus the tip display requirement (TIP-02) can be implemented without new routes — the work is a component-level feature addition to the existing bill editor page.

The database needs one schema change: a `quantity` integer column on the `items` table (the TypeScript types and calculation layer already anticipate this with `quantity ?? 1`). The Supabase declarative schema workflow (edit `supabase/schemas/01_tables.sql` → `pnpm db:diff` → `pnpm db:reset` → `pnpm gen-types`) is the required path for all schema work. No new library installs are needed — the stack already includes `lucide-react` for icons, Tailwind CSS for styling, and `@testing-library/react` + Vitest for tests.

The most technically nuanced parts are: (1) keyboard flow with Tab/Enter that does not conflict with browser defaults, (2) deduplication with scroll-and-flash UX requiring a `useRef` per row, and (3) the sticky footer that must be hidden when the item list is empty. The rest (CRUD operations, inline editing, quantity controls) follows the same server-action pattern already established in `src/actions/bill.ts`.

**Primary recommendation:** Implement the item list as a self-contained `ItemList` client component extracted from the edit page. Back it with a new `src/actions/item.ts` server-action module following the existing `bill.ts` pattern. Add `quantity` to the DB schema first, regenerate types, then build the UI layer.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Deduplication behavior
- When a duplicate is detected (same name + price), scroll to and briefly flash/highlight the matched row (~1 second), then increment its quantity by 1
- Name matching is case-insensitive with whitespace trimmed; price must also match exactly
- Duplicate detection is silent — no toast or modal, just the row highlight

#### Inline editing & quantity controls
- All item fields (name, price, quantity) are always-editable inputs — no click-to-edit toggle
- Quantity control: +/− buttons flanking a directly editable number field (both interactions supported)
- Delete: trash icon always visible on every row
- Pressing − at quantity 1 removes the row automatically (no confirmation)

#### Running subtotal display
- Sticky footer pinned to the bottom of the screen
- Shows three values: Subtotal | Tip (X%) | Total
- Values update instantly with no animation
- Footer is hidden when the item list is empty; appears once the first item is added

### Claude's Discretion
- Keyboard flow and Tab/Enter navigation design
- Exact visual styling of the highlighted duplicate row
- Layout and spacing of the sticky footer
- Row highlight color/animation implementation details

### Deferred Ideas (OUT OF SCOPE)

None — discussion stayed within phase scope.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| ITEM-01 | User can add an item with a name and price to a bill | New `addItem` server action + `ItemList` component with an add-row form |
| ITEM-02 | Each item has a quantity field (default 1); user can set N units | DB schema change: add `quantity integer not null default 1` to `items`; type regeneration; +/− controls in the row |
| ITEM-03 | Adding an item with same name+price increments quantity instead of creating duplicate | Client-side dedup check before calling `addItem`; useRef map for scroll+flash |
| ITEM-04 | Running subtotal (sum of all item price × quantity) is always visible | Sticky footer component; calculation uses `formatCurrency` already in `src/utils/calculations.ts` |
| ITEM-05 | User can edit an existing item's name, price, or quantity | `updateItem` server action; always-editable inputs — no toggle state needed |
| ITEM-06 | User can delete an item from a bill | `deleteItem` server action; trash icon button on each row |
| ITEM-07 | Tab key moves focus from item name field to price field | Explicit `tabIndex` ordering + `onKeyDown` handler blocking default Tab if needed |
| ITEM-08 | Enter key submits the current item row and opens a fresh empty row | `onKeyDown` on price field: `preventDefault` + call save + open new empty row |
| TIP-02 | Tip amount (in currency) is displayed alongside the subtotal | Sticky footer calculation: `tipAmount = Math.round(subtotal * tipPercentage / 100)`, display using `formatCurrency` |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| React (Next.js App Router) | 19.2.3 / 16.1.6 | Client component state and event handling | Already installed; edit page is already `'use client'` |
| Tailwind CSS | ^4 | Styling | Project standard; all existing UI uses Tailwind |
| lucide-react | ^0.575.0 | Trash, Plus, Minus icons | Already installed; used in existing UI |
| @supabase/supabase-js | ^2.97.0 | DB operations via server actions | Project standard; `src/lib/supabase.ts` already configured |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Vitest + @testing-library/react | ^4 / ^16 | Unit testing components and utilities | Co-located `*.test.tsx` files for any new logic |
| tw-animate-css | ^1.4.0 | CSS animation utilities | Row flash/highlight animation for duplicate detection |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Plain React `useState` for item list | React Query / SWR | Over-engineered for this scope; no real-time needs until Phase v2 |
| CSS `animation` for row flash | Framer Motion | Framer Motion is not installed; `tw-animate-css` already in devDeps |
| Server action per field blur | Debounced single action | Simpler to save on blur per field given the CRUD pattern in `bill.ts` |

**Installation:** No new packages needed.

## Architecture Patterns

### Recommended Project Structure
```
src/
├── actions/
│   ├── bill.ts          # existing
│   └── item.ts          # NEW: addItem, updateItem, deleteItem, getItemsByBillId
├── components/
│   └── ItemList.tsx     # NEW: entire item list UI (client component)
│   └── StickyFooter.tsx # NEW: subtotal/tip/total footer (or inline in ItemList)
├── utils/
│   └── calculations.ts  # existing — formatCurrency, subtotal logic
├── types/
│   └── index.ts         # existing — quantity field already typed as optional; needs cleanup after DB migration
└── app/
    └── bills/[share_token]/edit/
        └── page.tsx     # existing — add ItemList component here
```

### Pattern 1: Server Action Module for Items
**What:** Mirror the existing `src/actions/bill.ts` pattern — pure data-access functions returning `ActionResult<T>`, no `revalidatePath` or redirects.
**When to use:** All Supabase operations for items.
**Example:**
```typescript
// src/actions/item.ts
'use server';

import { supabase } from '@/lib/supabase';
import type { ActionResult, Item } from '@/types/index';

export async function getItemsByBillId(billId: string): Promise<ActionResult<Item[]>> {
  const { data, error } = await supabase
    .from('items')
    .select()
    .eq('bill_id', billId)
    .order('created_at', { ascending: true });
  if (error) return { ok: false, error: error.message };
  return { ok: true, data };
}

export async function addItem(billId: string, name: string, priceCents: number): Promise<ActionResult<Item>> {
  const { data, error } = await supabase
    .from('items')
    .insert({ bill_id: billId, name: name.trim(), price_cents: priceCents, quantity: 1 })
    .select()
    .single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, data };
}

export async function updateItem(itemId: string, patch: { name?: string; price_cents?: number; quantity?: number }): Promise<ActionResult<Item>> {
  const { data, error } = await supabase
    .from('items')
    .update(patch)
    .eq('item_id', itemId)
    .select()
    .single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, data };
}

export async function deleteItem(itemId: string): Promise<ActionResult<null>> {
  const { error } = await supabase.from('items').delete().eq('item_id', itemId);
  if (error) return { ok: false, error: error.message };
  return { ok: true, data: null };
}
```

### Pattern 2: Local State List with Optimistic UI
**What:** `ItemList` holds `items: Item[]` in local state. All mutations call a server action and then update local state from the response — no re-fetch needed.
**When to use:** Keeps UX snappy; avoids full page re-renders.
**Example:**
```typescript
const [items, setItems] = useState<Item[]>([]);

// After addItem succeeds:
setItems(prev => [...prev, result.data]);

// After updateItem succeeds:
setItems(prev => prev.map(i => i.item_id === result.data.item_id ? result.data : i));

// After deleteItem succeeds:
setItems(prev => prev.filter(i => i.item_id !== deletedId));
```

### Pattern 3: Keyboard Flow (Tab + Enter)
**What:** The "add item" row has name input and price input. Tab moves name → price (natural DOM order). Enter on price field saves and opens a new empty row.
**When to use:** Required by ITEM-07 and ITEM-08.
**Example:**
```typescript
function handlePriceKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
  if (e.key === 'Enter') {
    e.preventDefault();
    void handleSubmitNewItem();
  }
}

// After submit, focus new name input:
useEffect(() => {
  if (focusNewRow) {
    newNameInputRef.current?.focus();
    setFocusNewRow(false);
  }
}, [focusNewRow]);
```
Note: Tab between name → price is natural DOM order and needs no special handling as long as inputs are adjacent siblings in the DOM with no tabIndex overrides.

### Pattern 4: Deduplication with Scroll + Flash
**What:** Before calling `addItem`, check `items` array for a match (case-insensitive name trim + exact price). If found, call `updateItem` to increment quantity, scroll to the row, and flash it for ~1 second.
**When to use:** Required by ITEM-03 and the locked decision.
**Example:**
```typescript
const rowRefs = useRef<Map<string, HTMLTableRowElement>>(new Map());

function findDuplicate(name: string, priceCents: number): Item | undefined {
  return items.find(
    i => i.name.trim().toLowerCase() === name.trim().toLowerCase() && i.price_cents === priceCents
  );
}

async function handleSubmitNewItem() {
  const dup = findDuplicate(newName, newPriceCents);
  if (dup) {
    // Increment quantity
    const result = await updateItem(dup.item_id, { quantity: (dup.quantity ?? 1) + 1 });
    if (result.ok) {
      setItems(prev => prev.map(i => i.item_id === result.data.item_id ? result.data : i));
      // Scroll and flash
      const rowEl = rowRefs.current.get(dup.item_id);
      rowEl?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      setFlashingId(dup.item_id);
      setTimeout(() => setFlashingId(null), 1000);
    }
    return;
  }
  // ...normal add path
}
```
Flash styling: Tailwind ring or background color toggle controlled by `flashingId` state.

### Pattern 5: DB Schema Change (quantity column)
**What:** Add `quantity integer not null default 1` to the `items` table in `supabase/schemas/01_tables.sql`, then run the declarative schema workflow.
**When to use:** Must happen before any server actions reference `quantity`.
**Workflow:**
```bash
# 1. Edit supabase/schemas/01_tables.sql — add quantity column
# 2. Generate migration
pnpm db:diff add_item_quantity
# 3. Reset local DB to verify
pnpm db:reset
# 4. Regenerate TypeScript types
pnpm gen-types
```
After `gen-types`, `src/types/database.types.ts` will expose `quantity: number` on `items.Row`. Then update `src/types/index.ts` to change `quantity?: number` to `quantity: number` in `ItemWithAssignees` (since the DB column is now real and required).

### Pattern 6: Sticky Footer Subtotal
**What:** A `position: fixed; bottom: 0` bar showing Subtotal | Tip (X%) | Total — derived entirely from client-side `items` state, so it reacts immediately to every edit.
**When to use:** Required by ITEM-04 and TIP-02 (locked decision: hidden when items empty).
**Example:**
```typescript
// All calculated client-side, no server call needed
const subtotalCents = items.reduce((sum, i) => sum + i.price_cents * (i.quantity ?? 1), 0);
const tipAmountCents = Math.round(subtotalCents * tipPercentage / 100);
const totalCents = subtotalCents + tipAmountCents;

// Render:
{items.length > 0 && (
  <footer className="fixed bottom-0 left-0 right-0 bg-white border-t border-zinc-200 px-4 py-3">
    <div className="mx-auto max-w-2xl flex justify-between text-sm">
      <span>Subtotal: {formatCurrency(subtotalCents)}</span>
      <span>Tip ({tipPercentage}%): {formatCurrency(tipAmountCents)}</span>
      <span>Total: {formatCurrency(totalCents)}</span>
    </div>
  </footer>
)}
```

### Anti-Patterns to Avoid
- **Re-fetching items after every mutation:** Update local state from the `ActionResult` response instead. Re-fetching causes flicker and is unnecessary given server actions return the updated row.
- **Saving on every keystroke:** Save on `onBlur` for existing row fields (matches `bill.ts` pattern). Only the new-item row uses Enter to submit.
- **Hand-rolling a toast for duplicates:** The locked decision says duplicate detection is silent (scroll + flash only). No toast needed.
- **Using `id` instead of `item_id`:** The project convention is prefixed primary keys. Every Supabase query uses `.eq('item_id', ...)`, not `.eq('id', ...)`.
- **Putting `revalidatePath` in server actions:** The established pattern (`bill.ts`) keeps server actions as pure data-access. UI update logic belongs in the client component.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Currency formatting | Custom formatter | `formatCurrency` from `src/utils/calculations.ts` | Already handles CLP locale; single config point |
| Subtotal math | Custom loop | `items.reduce(...)` inline or extract to `calculations.ts` | Simple enough to inline; `calculatePersonSubtotals` is for assignment phase |
| Icon buttons (trash, +, −) | SVG hand-written | `lucide-react` (`Trash2`, `Plus`, `Minus`) | Already installed; consistent icon style |
| Flash animation | JS-timed class swap | `tw-animate-css` + Tailwind class conditional | Already in devDeps; no additional install |

**Key insight:** The entire subtotal calculation for Phase 3 is a simple `reduce` over local state — no need to call the full `calculatePersonSubtotals` function (which requires people + assignments). That heavier function is for the summary phase.

## Common Pitfalls

### Pitfall 1: quantity column not in DB when server actions run
**What goes wrong:** `addItem` tries to insert `quantity: 1` but the column doesn't exist yet → Supabase returns a schema error.
**Why it happens:** Schema change is done in the wrong order (types generated before `db:reset`).
**How to avoid:** Always do schema work as the first task: edit SQL → `pnpm db:diff` → `pnpm db:reset` → `pnpm gen-types`. Block all other tasks on this.
**Warning signs:** TypeScript type for `items.Insert` still shows no `quantity` field after `gen-types`.

### Pitfall 2: Tab key skipping price field
**What goes wrong:** If the quantity +/− buttons or other interactive elements appear between name and price in DOM order, Tab lands on them instead of price.
**Why it happens:** DOM order determines natural tab order.
**How to avoid:** Keep the new-item row as: `[name input] [price input] [submit button]`. The full item rows with +/−/trash render separately and do not interrupt the new-item tab flow.

### Pitfall 3: Enter key submitting outer form
**What goes wrong:** If inputs are inside a `<form>`, Enter in the price field triggers form submission instead of the custom handler.
**Why it happens:** Default form submission behavior.
**How to avoid:** Either use `e.preventDefault()` in the Enter handler, or don't wrap the item list in a `<form>` element (use a `<div>` instead and handle submission manually). The existing edit page does not use a surrounding form element for the bill fields.

### Pitfall 4: Sticky footer obscuring last item row
**What goes wrong:** The fixed footer overlaps the bottom of the scrollable list, making the last row inaccessible.
**Why it happens:** Fixed elements don't participate in layout flow.
**How to avoid:** Add `pb-20` (or similar bottom padding) to the main content container when the footer is visible, ensuring the last row scrolls above the footer.

### Pitfall 5: Dedup comparison case sensitivity
**What goes wrong:** "Burger" and "burger" are treated as different items → duplicate created.
**Why it happens:** Simple `===` string comparison.
**How to avoid:** Always use `.trim().toLowerCase()` on both sides of the name comparison. The locked decision specifies this explicitly.

### Pitfall 6: updateItem quantity race condition on fast double-submit
**What goes wrong:** User presses Enter twice quickly → two `updateItem` calls with the same base quantity → quantity only increments by 1 instead of 2.
**Why it happens:** Both calls read stale local state before either resolves.
**How to avoid:** Disable the submit button or set a `submitting` flag while the server action is in flight. Reset it after the response.

### Pitfall 7: `quantity` type mismatch after DB migration
**What goes wrong:** TypeScript errors because `ItemWithAssignees` still has `quantity?: number` (optional) but DB now returns `quantity: number` (required).
**Why it happens:** `src/types/index.ts` has a hand-written comment: "DB column arrives Phase 3; default 1 until then".
**How to avoid:** After `pnpm gen-types`, update `ItemWithAssignees` in `src/types/index.ts` to mark `quantity` as required (remove the `?`). Also remove the comment about "Added Phase 1".

## Code Examples

Verified patterns from existing codebase:

### ActionResult pattern (from src/actions/bill.ts)
```typescript
// Source: src/actions/bill.ts (existing project pattern)
export async function deleteItem(itemId: string): Promise<ActionResult<null>> {
  try {
    const { error } = await supabase
      .from('items')
      .delete()
      .eq('item_id', itemId);
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: null };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Unknown error' };
  }
}
```

### formatCurrency (from src/utils/calculations.ts)
```typescript
// Source: src/utils/calculations.ts (existing — already handles CLP)
import { formatCurrency } from '@/utils/calculations';
// formatCurrency(1500) → "$1.500" (CLP format)
```

### useRef for row scroll target
```typescript
// Attach ref to each item row
const rowRefs = useRef<Map<string, HTMLElement>>(new Map());

<tr
  ref={el => {
    if (el) rowRefs.current.set(item.item_id, el);
    else rowRefs.current.delete(item.item_id);
  }}
  className={flashingId === item.item_id ? 'bg-yellow-100' : ''}
>
```

### items table schema addition
```sql
-- supabase/schemas/01_tables.sql — add to items table definition
create table if not exists public.items (
  item_id     uuid primary key default gen_random_uuid(),
  bill_id     uuid not null references public.bills(bill_id) on delete cascade,
  name        text not null,
  price_cents integer not null default 0,
  quantity    integer not null default 1,   -- Phase 3 addition
  created_at  timestamptz not null default now()
);
```

### Lucide icons (already installed)
```typescript
import { Trash2, Plus, Minus } from 'lucide-react';

<button onClick={handleDelete} aria-label="Delete item">
  <Trash2 className="h-4 w-4 text-zinc-400 hover:text-red-500" />
</button>
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `useFormState` / `useActionState` | Direct server action call in event handler (no form state hook) | React 19 | The edit page already uses `async function` + `await` pattern directly; use the same |
| `revalidatePath` in server actions | Pure data-access actions; UI updates local state from response | Established in Phase 2 | No full re-renders; UI stays snappy |

**No deprecated patterns to avoid** for this phase's scope.

## Open Questions

1. **Should `ItemList` receive `bill` as a prop or re-fetch from context?**
   - What we know: The edit page already fetches and holds the `bill` object in state.
   - What's unclear: Whether to pass `bill.bill_id` and `bill.tip_percentage` as props to `ItemList`, or co-locate all fetching in `ItemList`.
   - Recommendation: Pass `billId` and `tipPercentage` as props — the page already owns the bill data and passing props avoids duplicate fetches. `ItemList` fetches items on mount independently.

2. **Where should `StickyFooter` live — separate component or inline in `ItemList`?**
   - What we know: The footer depends on `items` state and `tipPercentage`.
   - What's unclear: Whether future phases (assignment, summary) also need this footer.
   - Recommendation: Keep it inline in `ItemList` for Phase 3. Extract to `StickyFooter.tsx` only if a later phase requires sharing it.

3. **Should `updateItem` for quantity (dedup increment) also reset the new-item row inputs?**
   - What we know: After a dedup, the user was entering a new item; UX expectations differ.
   - What's unclear: Whether to clear the new-item row or leave it populated.
   - Recommendation: Clear and reset focus to name field — mirrors the successful add path and avoids leaving stale data in the form.

## Sources

### Primary (HIGH confidence)
- Existing codebase (`src/actions/bill.ts`, `src/types/index.ts`, `src/utils/calculations.ts`, `src/app/bills/[share_token]/edit/page.tsx`) — directly read; patterns established in Phase 2
- `supabase/schemas/01_tables.sql` — read; confirmed `quantity` column does not yet exist
- `package.json` — read; confirmed all needed libraries already installed
- `vitest.config.ts` + `src/test/setup.ts` — read; confirmed jsdom environment and testing-library available

### Secondary (MEDIUM confidence)
- Tailwind CSS v4 docs (from project usage) — sticky footer positioning with `fixed bottom-0`

### Tertiary (LOW confidence)
- `tw-animate-css` animation utilities for row flash — package is installed but specific class names not verified; fallback is plain Tailwind `bg-yellow-100` conditional

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all libraries verified in package.json; no installs needed
- Architecture: HIGH — directly derived from existing Phase 2 patterns in codebase
- Pitfalls: HIGH — most come from reading existing code and identifying gaps (quantity column, tab order, form submission)

**Research date:** 2026-02-28
**Valid until:** 2026-03-28 (stable stack)
