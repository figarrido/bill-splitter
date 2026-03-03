# Phase 4: People and Assignments - Research

**Researched:** 2026-03-01
**Domain:** React state management for relational UI (people + item-person assignments) in Next.js App Router
**Confidence:** HIGH

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Assignment UI — Item-centric, NOT a matrix

**This is a deviation from the roadmap success criteria**, which specifies "a checkbox matrix." The user decided item-centric scales better and is the right foundation for future proportional splits.

- Each item row shows all bill participants as small toggleable chips
- Tapping a chip assigns/unassigns that person to the item instantly (no dropdowns, no save button)
- Unassigned items show a subtle orange indicator on the row
- When participants exist but none are assigned to an item, that item is flagged

#### People list placement

- The page has three sections in order: Items → People → Assignment
- After adding items, user adds participants in a dedicated People section
- Below the People section, the item list re-renders with person chips on each row
- Flow is intentionally top-down: build the bill → define the group → assign

#### Participant management

- Add by name with a text input + button (duplicate names within same bill are rejected with an inline error)
- Each participant shown as a name pill with a remove (×) button
- Removing a participant silently removes all their assignments; the unassigned warnings on affected item rows immediately surface what needs attention

#### Warning style

- **Per-item**: subtle orange dot or "!" badge on each item row that has no assignees
- **Bill-level**: soft yellow/orange banner (below the people section or near the bottom) saying something like "2 items have no assignees — assign everyone before sharing"
- Warnings are informative, not alarming — zinc minimal style, not red/blocking

#### Future extensibility

Item-centric was chosen specifically to support proportional splits in a future phase. When proportions arrive, each person chip can carry a fraction (e.g., `[Alice 60%]`) without restructuring the UI. Planner should avoid architecturally coupling the assignment model to equal splits only.

### Claude's Discretion

- Exact chip visual design (size, color, active/inactive state)
- Whether people section and assignment chips appear simultaneously or only after ≥1 person is added
- Empty state for people section (before any participants added)
- Exact banner copy for the bill-level unassigned warning

### Deferred Ideas (OUT OF SCOPE)

- Proportional/fractional splits (e.g., Alice 60%, Bob 40% of an item) — future phase, but item-centric UI was chosen now to support this without a refactor
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| PEPL-01 | User can add a participant to a bill by name | `addPerson` server action (people table + unique constraint) |
| PEPL-02 | Participant names are unique within a bill (client-side + DB constraint) | DB has `people_bill_id_name_key` unique index already; map Postgres error code 23505 to user message |
| PEPL-03 | User can remove a participant from a bill | `deletePerson` server action; DB cascade on `item_people` handles assignment cleanup automatically |
| ASGN-01 | User can assign each item to one or more participants via item-centric chip UI | `setAssignees` server action using delete+insert strategy; chips read from local state |
| ASGN-02 | Items with no assignees are flagged with a visible warning | Derived from `assignee_ids.length === 0` in `ItemWithAssignees`; orange indicator per row + banner |
| SUMM-04 | Bills with unassigned items display a warning; sharing is discouraged until resolved | `has_unassigned_items` in `BillSummary` type already defined; banner in edit page when true |
</phase_requirements>

---

## Summary

Phase 4 adds participants and item-person assignments to the bill editor. The DB schema is already complete — `people`, `item_people` tables exist, RLS policies are in place, TypeScript types are generated and exported. The planner is working with a greenfield UI build on a finished data layer.

The primary work is three components and two server action files. The edit page (`src/app/bills/[share_token]/edit/page.tsx`) becomes the coordinator, holding `people` state and threading it down to both a new `PeopleSection` component (add/remove participants) and an extended `ItemList` or a new `AssignmentSection` component (item rows with person chips). The assignment action uses a replace-all strategy: when a chip is toggled, call `setAssignees(item_id, new_person_ids[])` which deletes all existing `item_people` rows for that item and inserts the new set — simpler than tracking individual add/remove operations.

State coordination is the central design challenge. People state lives in the edit page and must be available both to `PeopleSection` (to render pills) and to the assignment UI (to render chips per item row). Items state currently lives inside `ItemList` (isolated via `useState`). For Phase 4, items must also be accessible at the edit page level so unassigned-item warnings can be computed. The cleanest solution is to lift items state to the edit page and pass it down as props, or keep items inside `ItemList` and expose the computed `has_unassigned_items` flag via a callback prop.

**Primary recommendation:** Lift `people` state to the edit page; keep `items` state in `ItemList` but add a `people` prop and `onAssignmentChange` callback so the page can track `has_unassigned_items` for the bill-level banner.

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js App Router | 16.1.6 (installed) | Page routing, server actions | Already in use |
| React | 19.2.3 (installed) | Component state, hooks | Already in use |
| @supabase/supabase-js | ^2.97.0 (installed) | DB queries for people/item_people | Already in use for items/bills |
| Tailwind CSS | ^4 (installed) | Utility styling | Already in use |
| lucide-react | ^0.575.0 (installed) | Icons (X for remove pill, warning icon) | Already in use |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| shadcn/ui (radix-ui) | ^1.4.3 (installed) | Pre-built accessible components | If a Badge or Alert component saves time over hand-crafted chips |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| delete+insert for setAssignees | individual add/remove actions | Individual tracking is more complex; replace-all is atomic and simpler |
| Lifting items state to edit page | Keeping items in ItemList with callbacks | Full lift is cleaner long-term; callback pattern avoids prop drilling |

**Installation:** No new packages needed — all dependencies are already installed.

---

## Architecture Patterns

### Recommended Project Structure

```
src/
├── actions/
│   ├── bill.ts           # existing
│   ├── item.ts           # existing
│   └── person.ts         # NEW — addPerson, deletePerson, getPeopleByBillId, setAssignees
├── components/
│   ├── ItemList.tsx       # MODIFIED — accepts people prop, renders chips, unassigned indicator
│   └── PeopleSection.tsx  # NEW — add/remove participants
├── app/bills/[share_token]/edit/
│   └── page.tsx           # MODIFIED — holds people state, computes has_unassigned_items
└── types/index.ts         # no changes needed — types already defined
```

### Pattern 1: Server Action File for People and Assignments

**What:** A single `src/actions/person.ts` file following the exact same `ActionResult<T>` pattern as `item.ts`.
**When to use:** Any data mutation that touches `people` or `item_people` tables.
**Example:**

```typescript
// Source: established pattern from src/actions/item.ts
'use server';

import { supabase } from '@/lib/supabase';
import type { ActionResult, Person } from '@/types/index';

export async function getPeopleByBillId(billId: string): Promise<ActionResult<Person[]>> {
  try {
    const { data, error } = await supabase
      .from('people')
      .select()
      .eq('bill_id', billId)
      .order('created_at', { ascending: true });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Unknown error' };
  }
}

export async function addPerson(billId: string, name: string): Promise<ActionResult<Person>> {
  const trimmedName = name.trim();
  if (!trimmedName) return { ok: false, error: 'Name cannot be empty' };
  try {
    const { data, error } = await supabase
      .from('people')
      .insert({ bill_id: billId, name: trimmedName })
      .select()
      .single();
    if (error) {
      // 23505 = unique_violation — name already exists in this bill
      if (error.code === '23505') {
        return { ok: false, error: `"${trimmedName}" is already in this bill` };
      }
      return { ok: false, error: error.message };
    }
    return { ok: true, data };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Unknown error' };
  }
}

export async function deletePerson(personId: string): Promise<ActionResult<null>> {
  try {
    const { error } = await supabase.from('people').delete().eq('person_id', personId);
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: null };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Unknown error' };
  }
}
```

### Pattern 2: setAssignees — Replace-All Strategy

**What:** Toggle a chip by computing the new full list of person_ids and calling a single server action that deletes all existing rows for that item and inserts the new set.
**When to use:** Any assignment change — toggle on, toggle off, bulk clear (when person removed).
**Why replace-all:** Avoids tracking which rows to add vs. delete; the operation is idempotent; no partial-state bugs.

```typescript
// Source: established pattern, Supabase JS v2 docs
export async function setAssignees(
  itemId: string,
  personIds: string[],
): Promise<ActionResult<null>> {
  try {
    // Step 1: delete all existing assignments for this item
    const { error: deleteError } = await supabase
      .from('item_people')
      .delete()
      .eq('item_id', itemId);
    if (deleteError) return { ok: false, error: deleteError.message };

    // Step 2: insert the new set (skip if empty — item intentionally unassigned)
    if (personIds.length > 0) {
      const rows = personIds.map((pid) => ({ item_id: itemId, person_id: pid }));
      const { error: insertError } = await supabase.from('item_people').insert(rows);
      if (insertError) return { ok: false, error: insertError.message };
    }
    return { ok: true, data: null };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Unknown error' };
  }
}
```

### Pattern 3: Loading Assignees with Items

**What:** When fetching items for the assignment view, also fetch item_people rows so assignee_ids are available immediately.
**When to use:** When rendering ItemList with chip UI — chips need to know current assignment state.

```typescript
// Extended getItemsWithAssignees in person.ts or item.ts
export async function getItemsWithAssigneesByBillId(
  billId: string,
): Promise<ActionResult<ItemWithAssignees[]>> {
  try {
    const { data: items, error: itemsError } = await supabase
      .from('items')
      .select()
      .eq('bill_id', billId)
      .order('created_at', { ascending: true });
    if (itemsError) return { ok: false, error: itemsError.message };

    const { data: assignments, error: asgError } = await supabase
      .from('item_people')
      .select('item_id, person_id')
      .in('item_id', items.map((i) => i.item_id));
    if (asgError) return { ok: false, error: asgError.message };

    const assigneeMap = new Map<string, string[]>();
    for (const row of assignments) {
      if (!assigneeMap.has(row.item_id)) assigneeMap.set(row.item_id, []);
      assigneeMap.get(row.item_id)!.push(row.person_id);
    }
    const result: ItemWithAssignees[] = items.map((item) => ({
      ...item,
      assignee_ids: assigneeMap.get(item.item_id) ?? [],
    }));
    return { ok: true, data: result };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Unknown error' };
  }
}
```

### Pattern 4: PeopleSection Component

**What:** Self-contained client component — renders the participant pill list and add-by-name input.
**State:** People state lives in the parent (edit page) and is passed as props. Mutations call server actions and update parent state via callback.

```typescript
// src/components/PeopleSection.tsx
'use client';
import { useState } from 'react';
import { X } from 'lucide-react';
import { addPerson, deletePerson } from '@/actions/person';
import type { Person } from '@/types/index';

interface PeopleSectionProps {
  billId: string;
  people: Person[];
  onAdd: (person: Person) => void;
  onRemove: (personId: string) => void;
}
```

### Pattern 5: ItemList Extended with Assignment Chips

**What:** Extend the existing `ItemList` component to accept a `people` prop. When people is non-empty, render toggleable chips below (or alongside) each item row.
**Key decision:** ItemList changes from working with `Item[]` to `ItemWithAssignees[]` internally, and calls `setAssignees` on chip toggle.

```typescript
// Modified interface
interface ItemListProps {
  billId: string;
  tipPercentage: number;
  people: Person[];               // NEW — empty array = no chips shown
  onUnassignedChange?: (count: number) => void; // NEW — notifies parent
}
```

### Anti-Patterns to Avoid

- **Separate add/remove actions for item_people:** Tracking per-row changes is error-prone. Replace-all on each toggle is cleaner.
- **People state only inside PeopleSection:** The edit page needs it to pass to ItemList for chip rendering. Always lift to the common ancestor.
- **Re-fetching all items after every chip toggle:** Update local `items` state optimistically — only fall back to refetch on error.
- **Blocking the chip toggle with a loading spinner:** The interaction must feel instant. Fire the server action, update state immediately, revert only on error.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Duplicate name detection | Client-only name check | DB unique constraint (`people_bill_id_name_key`) + map Postgres error code 23505 | Client check can race; DB is the source of truth |
| Cascading assignment cleanup on person delete | Manual cleanup of `item_people` rows | DB `ON DELETE CASCADE` on `item_people.person_id` | Already defined in schema; deleting a person row removes all their `item_people` rows automatically |
| Optimistic chip toggle logic | Complex undo queues | Simple state flip + revert on error | The interaction is low-risk; no need for a full optimistic update library |

**Key insight:** The DB already does the heavy lifting — unique name constraint, cascade deletes. The UI just needs to handle error codes correctly.

---

## Common Pitfalls

### Pitfall 1: People State Lives in the Wrong Component

**What goes wrong:** `people` state is isolated inside `PeopleSection`. `ItemList` can't access it to render chips. Developer adds a second `useEffect` + fetch inside `ItemList`, leading to two sources of truth.
**Why it happens:** Natural reflex to keep state close to the component that needs it.
**How to avoid:** Lift `people` state to `EditBillPage` from the start. Pass it down to both `PeopleSection` (for pill rendering + mutations) and `ItemList` (for chip rendering).
**Warning signs:** ItemList doing its own `getPeopleByBillId` fetch, or people count differing between sections.

### Pitfall 2: Forgetting to Load Existing Assignments on Page Load

**What goes wrong:** People and items load correctly, but chips are all unchecked even if assignments exist in the DB. This happens when `getItemsByBillId` is used instead of `getItemsWithAssigneesByBillId`.
**Why it happens:** Phase 3 used `getItemsByBillId` which returns `Item[]`, not `ItemWithAssignees[]`. The richer query must be used in Phase 4.
**How to avoid:** Replace `getItemsByBillId` usage in the edit page with a query that also joins `item_people`.
**Warning signs:** Chips always start unchecked; toggling a chip "double-adds" on page reload.

### Pitfall 3: Optimistic Toggle Reverting to Wrong State

**What goes wrong:** User rapidly toggles a chip. Second toggle fires before first server action completes. Server response from the first action reverts the second toggle's local state.
**Why it happens:** Closure over stale `items` state in the async handler.
**How to avoid:** Use the functional form of `setItems` (`prev => ...`) so each update applies to the latest state. Consider a `toggling` set (e.g., `Set<string>`) to disable chips while their action is in-flight.
**Warning signs:** Chips "bounce" back after rapid clicking.

### Pitfall 4: 23505 Error Not Mapped to User-Friendly Message

**What goes wrong:** Duplicate person name shows raw Postgres error `duplicate key value violates unique constraint "people_bill_id_name_key"`.
**Why it happens:** Generic error fallback — Supabase returns the Postgres constraint error verbatim.
**How to avoid:** Explicitly check `error.code === '23505'` in `addPerson` and return a friendly message. See code example above.
**Warning signs:** Long technical error strings appear in the UI.

### Pitfall 5: ItemList Table Layout Breaking with Chips Column

**What goes wrong:** Adding chips to each item row stretches the table and breaks the sticky footer layout or overlaps with delete buttons.
**Why it happens:** The current table has fixed-width columns designed for 4 columns (name, price, qty, delete). Chips need responsive space.
**How to avoid:** Render chips below the item row inside a `<td colSpan={4}>` sub-row, or restructure to use a `<div>` layout instead of `<table>`. A sub-row approach preserves the existing table structure with minimal changes.
**Warning signs:** Layout regression on the existing item table.

### Pitfall 6: Bill-Level Warning Flickering During Load

**What goes wrong:** Banner shows "N items unassigned" briefly on page load before assignments are fetched, then disappears — creates confusing flash.
**Why it happens:** `has_unassigned_items` is computed before assignment data arrives.
**How to avoid:** Compute `has_unassigned_items` only after both items and assignments have loaded (`!loading`). Show no banner during load state.
**Warning signs:** Orange banner flashes on every page load.

---

## Code Examples

Verified patterns from existing codebase:

### Supabase Unique Constraint Error Handling

```typescript
// Source: established pattern; Postgres error code 23505 = unique_violation
if (error.code === '23505') {
  return { ok: false, error: `"${trimmedName}" is already in this bill` };
}
```

### Optimistic Chip Toggle (functional setState)

```typescript
// Source: established pattern from React docs — functional update avoids stale closure
function handleChipToggle(itemId: string, personId: string) {
  setItems((prev) =>
    prev.map((item) => {
      if (item.item_id !== itemId) return item;
      const already = item.assignee_ids.includes(personId);
      const newIds = already
        ? item.assignee_ids.filter((id) => id !== personId)
        : [...item.assignee_ids, personId];
      return { ...item, assignee_ids: newIds };
    }),
  );
  // Fire server action asynchronously; revert on error
  void setAssignees(itemId, newPersonIds).then((result) => {
    if (!result.ok) {
      // Revert: refetch or flip back
    }
  });
}
```

### Chip Visual (Zinc minimal, toggleable)

```typescript
// Source: established design language from existing ItemList + edit page
// Active: dark zinc background, white text
// Inactive: zinc border, zinc text
<button
  type="button"
  onClick={() => handleChipToggle(item.item_id, person.person_id)}
  className={
    item.assignee_ids.includes(person.person_id)
      ? 'rounded-full bg-zinc-800 px-2 py-0.5 text-xs text-white'
      : 'rounded-full border border-zinc-300 px-2 py-0.5 text-xs text-zinc-600 hover:border-zinc-500'
  }
>
  {person.name}
</button>
```

### Unassigned Item Indicator (per-row orange dot)

```typescript
// Source: design decision from CONTEXT.md
{item.assignee_ids.length === 0 && people.length > 0 && (
  <span
    aria-label="No assignees"
    className="inline-block h-2 w-2 rounded-full bg-orange-400"
  />
)}
```

### Bill-Level Warning Banner

```typescript
// Source: design decision from CONTEXT.md
{hasUnassignedItems && !loading && (
  <div className="rounded-md border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-800">
    Some items have no assignees — assign everyone before sharing.
  </div>
)}
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `getItemsByBillId` returns `Item[]` | Phase 4 needs `ItemWithAssignees[]` with `assignee_ids` | Phase 4 | Must replace or supplement the items fetch |
| `ItemList` manages its own items state | Items state may need to move to edit page | Phase 4 | Required so edit page can compute `has_unassigned_items` |
| `ItemList` renders 4 columns | Phase 4 adds chips to item rows | Phase 4 | Layout must accommodate chips without breaking existing columns |

---

## Open Questions

1. **Items state: lift fully or use callback?**
   - What we know: Items state is currently inside `ItemList`. The edit page needs to know `has_unassigned_items`.
   - What's unclear: Whether it's better to lift the full items state to the page (cleaner, more testable) or to keep it in `ItemList` and pass an `onUnassignedChange` callback.
   - Recommendation: Lift items state fully to the edit page. The component has grown complex enough that the edit page acting as coordinator is cleaner. `ItemList` becomes a presentational component receiving items as props.

2. **Assignment chips placement: sub-row vs. new column vs. separate section?**
   - What we know: CONTEXT.md says the page order is Items → People → Assignments, with chips on item rows in the assignment section.
   - What's unclear: Whether "assignment section" means a third separate component below the People section that re-renders the item list, or chips added inline to the existing Items table.
   - Recommendation: A separate `AssignmentSection` component (below People) that renders the item list with chips. This keeps `ItemList` clean and avoids retrofitting chip logic into the item-editing table. The Items section remains read-only in the assignment view; editing happens in the Items section above.

---

## Sources

### Primary (HIGH confidence)

- Codebase inspection: `src/types/index.ts`, `src/actions/item.ts`, `src/actions/bill.ts`, `src/components/ItemList.tsx`, `src/app/bills/[share_token]/edit/page.tsx`
- Codebase inspection: `supabase/schemas/01_tables.sql`, `02_constraints.sql`, `03_rls.sql`, `src/types/database.types.ts`
- CONTEXT.md: locked design decisions for Phase 4

### Secondary (MEDIUM confidence)

- Supabase JS v2 error codes: Postgres `23505` = `unique_violation` (standard Postgres spec, consistent across versions)
- React functional `setState` pattern for avoiding stale closures — core React docs behavior

### Tertiary (LOW confidence)

- None — all findings grounded in codebase inspection or established patterns

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all packages already installed and in use
- Architecture: HIGH — patterns derived directly from existing code in the repo
- Pitfalls: HIGH — derived from examining current ItemList implementation + Supabase constraint behavior
- DB schema: HIGH — schema files read directly; all tables and constraints confirmed present

**Research date:** 2026-03-01
**Valid until:** 2026-04-01 (stable stack — Next.js, Supabase JS, Tailwind)
