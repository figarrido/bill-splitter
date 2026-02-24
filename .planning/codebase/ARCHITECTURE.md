# Architecture

**Analysis Date:** 2026-02-23

## Pattern Overview

**Overall:** Layered Next.js application with clear separation between data access, business logic, UI components, and routes.

**Key Characteristics:**
- **Server Components by Default** — Most components are Server Components; `'use client'` only for interactive forms/matrices
- **Supabase for Data** — PostgreSQL backend accessed via `@supabase/supabase-js` client
- **Share Token Access Control** — No authentication in MVP; bills accessed via unique `share_token` UUID embedded in URLs
- **Type Safety** — Full TypeScript with auto-generated database types from schema
- **Path Aliases** — `@/*` maps to `src/*` for clean imports

## Layers

**Presentation Layer:**
- Purpose: Render UI and handle user interactions
- Location: `src/app/` (routes), `src/components/` (components)
- Contains: Next.js App Router pages, React components using shadcn/ui
- Depends on: `src/lib/supabase.ts` (data client), `src/types/index.ts` (type definitions)
- Used by: Browser via HTTP requests

**Server Action Layer (Data Mutation):**
- Purpose: Handle all write operations to the database; provide a backend API layer
- Location: `src/app/actions/` (planned, following MVP phases)
- Contains: Server action functions for bills, items, people, assignments
- Depends on: Supabase client, database schema
- Used by: Client-side forms and interactive components

**Business Logic Layer:**
- Purpose: Pure, testable utility functions for calculations and transformations
- Location: `src/lib/calculations.ts` (planned in Phase 2)
- Contains: `splitItem()`, `calcBillSummary()`, and other pure functions
- Depends on: Type definitions only
- Used by: Server actions, components requiring computed data

**Data Access Layer:**
- Purpose: Initialize and export Supabase client
- Location: `src/lib/supabase.ts`
- Contains: Supabase client instantiation with environment variables
- Depends on: `@supabase/supabase-js` SDK, environment configuration
- Used by: Server actions, components reading data

**Type Definition Layer:**
- Purpose: Centralize all TypeScript types for compile-time safety
- Location: `src/types/index.ts` (application types), `src/types/database.types.ts` (auto-generated)
- Contains: Database row types (`Bill`, `Item`, `Person`, `ItemPerson`), enriched types (`ItemWithAssignees`, `BillSummary`), action input types, response wrappers (`ActionResult<T>`)
- Depends on: Auto-generated types from Supabase schema
- Used by: All layers for type checking

**Database Schema Layer:**
- Purpose: Declare schema as source of truth; manage migrations
- Location: `supabase/schemas/` (01_tables.sql, 02_constraints.sql, 03_rls.sql), `supabase/migrations/` (generated)
- Contains: Table definitions, constraints, RLS policies, foreign keys, indexes
- Depends on: PostgreSQL via Supabase
- Used by: Type generation, local development, production deployments

## Data Flow

**Creating a Bill:**

1. User submits form on `/bills/new` page
2. Form calls server action `createBill(input: CreateBillInput)` with bill name
3. Server action executes `supabase.from('bills').insert(...)` to write to database
4. Returns `ActionResult<Bill>` with the created bill row
5. Client redirects to `/bills/[billId]` where `billId` is the `bill_id` UUID

**Viewing Bill Summary:**

1. User navigates to `/bills/[id]/summary` with `share_token` in URL or query string
2. Page server component queries `supabase.from('bills').select('*')` to fetch bill
3. For each item, fetches associated people via `item_people` junction table
4. Calculation layer (`calcBillSummary()`) computes per-person totals from items and assignments
5. Renders read-only `BillSummary` component showing amounts owed

**Assigning People to Items:**

1. User toggles a checkbox in `AssignmentMatrix` component
2. Component calls server action `setAssignees(input: SetAssigneesInput)`
3. Server action deletes all existing `item_people` rows for that item, then inserts new ones
4. Component optimistically updates local state; server action confirms persistence

**State Management:**

- **Database State:** Single source of truth in Supabase PostgreSQL
- **UI State:** React hooks in `'use client'` components for form inputs, toggles, modals
- **No Global State Manager:** Direct Supabase queries and server actions keep data fresh
- **Computed State:** `BillSummary` computed on-demand from database rows using pure functions

## Key Abstractions

**Bill Entity:**
- Purpose: Represents a top-level bill document with multiple items and participants
- Examples: `src/types/index.ts` (`Bill` type), `supabase/schemas/01_tables.sql` (`bills` table)
- Pattern: Accessed via `share_token` UUID; contains `bill_id`, `name`, `created_at`, `share_token`

**ItemWithAssignees:**
- Purpose: Enriches a database `Item` row with a list of person IDs assigned to it
- Examples: `src/types/index.ts` (type definition), used in forms and summary calculations
- Pattern: Computed by joining `items` with `item_people` to build assignee lists

**BillSummary:**
- Purpose: Complete computed bill state for rendering: all items, people, and per-person totals
- Examples: `src/types/index.ts` (type definition), populated by calculation layer
- Pattern: Immutable snapshot including `has_unassigned_items` flag to block incomplete bills from sharing

**ActionResult<T>:**
- Purpose: Wrapper for server action responses to distinguish success from failure
- Examples: `src/types/index.ts` (type definition)
- Pattern: `{ ok: true; data: T } | { ok: false; error: string }` allows exhaustive error handling

## Entry Points

**Web Application:**
- Location: `src/app/page.tsx`
- Triggers: Browser navigation to `/`
- Responsibilities: Display home page with recent bills list and "Create Bill" CTA

**Bill Editor Page:**
- Location: `src/app/bills/[id]/page.tsx` (planned)
- Triggers: User navigates to `/bills/[id]` after creating a bill
- Responsibilities: Fetch bill data, render forms for adding items/people, show assignment matrix

**Bill Summary Page (Shareable):**
- Location: `src/app/bills/[id]/summary.tsx` (planned)
- Triggers: User shares via `share_token` URL or friend opens shared link
- Responsibilities: Validate `share_token`, render read-only summary table, allow copying share link

**API Routes (Future):**
- Location: `src/app/api/` (planned for future phases or non-SSR scenarios)
- Triggers: Direct HTTP requests from clients
- Responsibilities: May support webhooks, external integrations, or non-Next.js clients

## Error Handling

**Strategy:** Server actions return `ActionResult<T>` wrapper; UI displays user-friendly messages from error strings.

**Patterns:**
- **Validation Errors:** Input validation happens in server actions before database writes; return `{ ok: false; error: "..." }`
- **Constraint Violations:** Database constraints (unique person names, non-negative prices) enforced at DB layer; caught in server actions and returned as `ActionResult`
- **Not Found Errors:** When fetching a bill by `bill_id`, if row doesn't exist, return error in `ActionResult` rather than throwing
- **RLS Policy Failures:** RLS policies on Supabase tables allow public read/write in MVP; RLS violations return Supabase client errors caught in try-catch blocks in server actions

## Cross-Cutting Concerns

**Logging:** `console.warn()` and `console.error()` allowed by ESLint; used in server actions for debugging

**Validation:**
- Client-side: shadcn/ui form components with HTML5 validation
- Server-side: Explicit checks in server actions before database operations (e.g., `price_cents >= 0`, person names not empty)

**Authentication:** Share token via URL/query string; validated in page components before rendering protected content (MVP has open RLS, app layer enforces access)

---

*Architecture analysis: 2026-02-23*
