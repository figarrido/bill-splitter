# Bill Splitter — High-Level Project Plan

## Goal

A web app for splitting bills by item. Users can add a bill, list its items with prices, assign each item to one or more people, and see how much each person owes.

---

## Data Model

```
Bill         → has many Items, has many People
Item         → belongs to Bill, priced in cents (integer)
Person       → belongs to Bill
ItemPerson   → junction: (item_id, person_id) — who shares an item
```

Prices stored as **integers (cents)** to avoid floating-point rounding.

---

## Key Assumptions

- **No auth in MVP** — bills accessed via a unique `share_token` (UUID) embedded in the URL
- Items split **evenly** among assigned people (no custom percentages in MVP)
- Single currency, no tip/tax in MVP
- Person names must be unique within a bill
- Rounding in even splits: remainder (integer division) goes to the first person alphabetically (deterministic)

---

## Happy Paths

1. User opens app → clicks "Create Bill" → enters bill name
2. Adds items (name + price) one by one
3. Adds people (names) one by one
4. For each item, checks which people share it
5. Views per-person breakdown table
6. Copies share link → sends to friends who can view read-only summary

---

## Edge Cases

| Scenario | Handling |
|---|---|
| Item assigned to nobody | Surface warning; block sharing until resolved |
| Person with no assigned items | Show $0 — valid, no error |
| Single person on a bill | They owe the full total |
| Rounding error (e.g., $10 ÷ 3) | Remainder to first person alphabetically |
| Zero-price item | Allowed, $0 contribution |
| Duplicate person names | Prevent at input (client + DB unique constraint) |
| Empty bill (no items) | Allowed; summary shows everyone at $0 |
| Large bills (100+ items) | Pagination or virtual scroll in UI |

---

## Phases

### Phase 1 — Data Foundation

**Deliverables:** Declarative DB schema, TypeScript types

**Supabase declarative schema workflow:**
- Schema SQL files live in `supabase/schemas/` (numbered for load order)
- `config.toml` → `[db.migrations].schema_paths` points to these files
- `supabase db diff -f <name>` auto-generates migration files from the schema diff
- `supabase db reset` applies schema locally for testing

**Files:**
- `supabase/schemas/01_tables.sql` — `bills`, `items`, `people`, `item_people` tables
- `supabase/schemas/02_constraints.sql` — unique constraints, foreign keys, indexes
- `supabase/schemas/03_rls.sql` — Row-Level Security policies (public read via share_token)
- `supabase/config.toml` — update `schema_paths`
- `src/types/index.ts` — `Bill`, `Item`, `Person`, `ItemAssignment`, `BillSummary` types

---

### Phase 2 — Calculation Logic

**Deliverables:** Pure utility functions with full unit-test coverage

- `src/lib/calculations.ts`
  - `splitItem(priceInCents, assigneeCount) → number[]`
  - `calcBillSummary(items, assignments) → Map<personId, totalCents>`
- `src/lib/calculations.test.ts` — Vitest unit tests (no DB required)

Keeping calculations pure and tested independently from the API makes them easy to verify and reuse.

---

### Phase 3 — Data Layer (Server Actions)

**Deliverables:** Server actions for all mutations

- `src/app/actions/bills.ts` — create, read, delete bill
- `src/app/actions/items.ts` — add, update, delete item
- `src/app/actions/people.ts` — add, delete person
- `src/app/actions/assignments.ts` — replace set of people for an item
- `src/app/actions/summary.ts` — compute per-person totals

Access control: all operations on a bill require the bill's `share_token` to be present.

---

### Phase 4 — Core UI Components

**Deliverables:** Reusable components in `src/components/`

- `BillForm` — create/rename bill
- `ItemList` + `ItemRow` + `ItemForm` — add, edit, delete items
- `PeopleList` + `PersonForm` — add, remove people
- `AssignmentMatrix` — checkbox grid (people as columns, items as rows) for item assignment
- `BillSummary` — per-person total table (read-only)
- `ShareButton` — copy share URL to clipboard

All use shadcn/ui primitives. Server Components by default; `'use client'` only where interactivity is needed (forms, matrix).

---

### Phase 5 — Pages & Navigation

**Deliverables:** Routes in `src/app/`

| Route | Description |
|---|---|
| `/` | Home: recent bills list + "Create Bill" CTA |
| `/bills/new` | Create bill (redirects to `/bills/[id]` on success) |
| `/bills/[id]` | Bill editor: items, people, assignments |
| `/bills/[id]/summary` | Read-only shareable summary (accessible via share_token) |

---

### Phase 6 — UX Polish

**Deliverables:** Production-ready experience

- Loading skeletons for async fetches
- Empty states with helpful copy ("No items yet — add your first item")
- Toast notifications for errors (Sonner)
- Optimistic UI for item/person add/remove
- Responsive layout (mobile-first)
- Warn when items have no assignees (block share link)

---

### Phase 7 — Testing

**Deliverables:** Test coverage for critical paths

- **Unit**: `calculations.test.ts` — split and summary logic
- **Unit**: type guard utilities
- **Integration**: API route / server action tests with Supabase test client
- **Component**: `AssignmentMatrix`, `BillSummary` with mocked data

---

## Verification Checklist

After all phases:
1. `pnpm dev` — full happy path: create bill → add items + people → assign → view summary
2. Copy share link → open in incognito → verify read-only summary loads
3. `pnpm test` — all tests pass (including calculation edge cases)
4. `pnpm build` — no TypeScript or lint errors
5. `pnpm lint` — no warnings
6. `supabase db reset` — schema applies cleanly from scratch

---

## Critical Files

| File | Phase | Action |
|---|---|---|
| `PLAN.md` | — | This file (project plan) |
| `supabase/schemas/01_tables.sql` | 1 | Create |
| `supabase/schemas/02_constraints.sql` | 1 | Create |
| `supabase/schemas/03_rls.sql` | 1 | Create |
| `supabase/config.toml` | 1 | Edit (`schema_paths`) |
| `src/types/index.ts` | 1 | Edit |
| `src/lib/calculations.ts` | 2 | Create |
| `src/lib/calculations.test.ts` | 2 | Create |
| `src/app/actions/` | 3 | Create |
| `src/components/` | 4 | Create |
| `src/app/(routes)/` | 5 | Create |
