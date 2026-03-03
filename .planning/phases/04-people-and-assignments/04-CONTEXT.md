# Phase 4: People and Assignments - Context

**Gathered:** 2026-03-01
**Status:** Ready for planning

<domain>
## Phase Boundary

Add participants to a bill and assign each item to the people who ordered it, with visible feedback on unassigned items. Creating the summary view and sharing are Phase 5.

</domain>

<decisions>
## Implementation Decisions

### Assignment UI — Item-centric, NOT a matrix

**This is a deviation from the roadmap success criteria**, which specifies "a checkbox matrix." The user decided item-centric scales better and is the right foundation for future proportional splits.

- Each item row shows all bill participants as small toggleable chips
- Tapping a chip assigns/unassigns that person to the item instantly (no dropdowns, no save button)
- Unassigned items show a subtle orange indicator on the row
- When participants exist but none are assigned to an item, that item is flagged

### People list placement

- The page has three sections in order: Items → People → Assignment
- After adding items, user adds participants in a dedicated People section
- Below the People section, the item list re-renders with person chips on each row
- Flow is intentionally top-down: build the bill → define the group → assign

### Participant management

- Add by name with a text input + button (duplicate names within same bill are rejected with an inline error)
- Each participant shown as a name pill with a remove (×) button
- Removing a participant silently removes all their assignments; the unassigned warnings on affected item rows immediately surface what needs attention

### Warning style

- **Per-item**: subtle orange dot or "!" badge on each item row that has no assignees
- **Bill-level**: soft yellow/orange banner (below the people section or near the bottom) saying something like "2 items have no assignees — assign everyone before sharing"
- Warnings are informative, not alarming — zinc minimal style, not red/blocking

### Future extensibility

Item-centric was chosen specifically to support proportional splits in a future phase. When proportions arrive, each person chip can carry a fraction (e.g., `[Alice 60%]`) without restructuring the UI. Planner should avoid architecturally coupling the assignment model to equal splits only.

### Claude's Discretion

- Exact chip visual design (size, color, active/inactive state)
- Whether people section and assignment chips appear simultaneously or only after ≥1 person is added
- Empty state for people section (before any participants added)
- Exact banner copy for the bill-level unassigned warning

</decisions>

<specifics>
## Specific Ideas

- The item-centric approach was chosen over a matrix specifically for scalability and future proportional splits
- The assignment interaction should feel lightweight — tap a name, it toggles, no confirmation needed

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets

- `ItemList` (`src/components/ItemList.tsx`): Table-based component already wired to the edit page. Assignment chips will either extend each row or be a new column. The component currently manages its own items state with `useState` + server action calls.
- `ItemWithAssignees` type (`src/types/index.ts`): Already defined as `Item & { assignee_ids: string[] }` — the assignment model is already typed.
- `Person`, `AddPersonInput`, `SetAssigneesInput` types: All already defined in `src/types/index.ts`. No schema or type work needed for these shapes.
- `src/actions/bill.ts`, `src/actions/item.ts`: Established pattern for server actions returning `ActionResult<T>`. A new `src/actions/people.ts` (or `person.ts`) would follow the same pattern.

### Established Patterns

- Client components use `useState` + `useEffect` for data fetching, then call server actions for mutations
- Server actions return `{ ok: true; data: T } | { ok: false; error: string }`
- Zinc minimal design: `zinc-50` background, `zinc-200` borders, `zinc-900` text, small rounded inputs
- Page layout: centered `max-w-2xl` with `px-4 py-8`

### Integration Points

- `src/app/bills/[share_token]/edit/page.tsx`: The edit page already renders `<ItemList billId={bill.bill_id} ... />`. People section and assignment chips will be added here.
- The DB schema (`supabase/schemas/01_tables.sql`) will need `people` and `item_people` tables if not already present — researcher should verify.
- `SetAssigneesInput` (`item_id`, `person_ids[]`) is the shape for the assignment server action — replaces the full set of assignees for one item.

</code_context>

<deferred>
## Deferred Ideas

- Proportional/fractional splits (e.g., Alice 60%, Bob 40% of an item) — future phase, but item-centric UI was chosen now to support this without a refactor

</deferred>

---

*Phase: 04-people-and-assignments*
*Context gathered: 2026-03-01*
