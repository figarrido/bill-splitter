# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A web app for splitting bills by item. Users can add a bill, list its items with prices, assign each item to one or more participants, and see how much each participant owes.

## Tech Stack

- **Framework**: Next.js (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS + shadcn/ui
- **Database**: Supabase (PostgreSQL)
- **Testing**: Vitest
- **Package Manager**: pnpm

## Commands

```bash
# Install dependencies
pnpm install

# Run dev server
pnpm dev

# Build for production
pnpm build

# Run tests
pnpm test

# Run a single test
pnpm vitest run src/path/to/test.test.ts

# Run tests in watch mode
pnpm test:watch

# Lint
pnpm lint

# Typecheck
pnpm typecheck

# --- Supabase / Database ---

# Generate TypeScript types from the local Supabase DB schema
# Requires Supabase to be running (pnpm exec supabase start)
pnpm gen-types

# Generate a migration file from the diff between supabase/schemas/ and supabase/migrations/
# (`supabase db schema declarative sync`, pg-delta engine). Run this after editing any file in supabase/schemas/.
# <name> should be a short snake_case description, e.g. "init_schema" or "add_share_token"
pnpm db:diff <name>

# Reset local DB: drops everything, re-applies all migrations, runs seed
pnpm db:reset
```

### Database tests

pgTAP tests live in `supabase/tests/*_test.sql`. The `db` CI job runs them and fails if `src/types/database.types.ts` is out of date. It does nothing on a pull request that changes no database file.

```bash
pnpm exec supabase start     # applies the migrations to a new local database
pnpm db:reset                # only if it was already running and the migrations changed
pnpm exec supabase test db
pnpm exec supabase stop
```

Keep them fast; the whole suite should stay under a minute:

- Test what only the database decides: policies, constraints, functions. Money rules are unit tests.
- One file per table or function, in one transaction that ends in `rollback`, with only the rows it needs. No `pg_sleep`, no large seeds.
- Past a minute, split the files over parallel CI jobs, each with its own database (`supabase test db <path>...`). Files sharing one database would wait on each other's locks.

## Git Commits

- Use **Conventional Commits**: `type(scope): description`
  - Common types: `feat`, `fix`, `chore`, `docs`, `refactor`, `test`, `style`
  - Scope is optional but recommended (e.g., `feat(db)`, `fix(calculations)`)
- Commits must be **atomic**: each commit does one thing and groups only related changes
  - DB schema changes → one commit
  - TypeScript types → one commit
  - A new component + its test → one commit
  - Never mix unrelated concerns (e.g., a bug fix and a refactor) in the same commit

## Architecture

- **App Router**: Routes live in `src/app/`
- **Components**: Reusable UI components in `src/components/` (shadcn/ui components in `src/components/ui/`)
- **Actions**: Server actions in `src/actions/` (data-access functions using Supabase)
- **Utils**: Pure utility functions in `src/utils/` (calculations, formatting — no side effects)
- **Lib**: External service clients in `src/lib/` (Supabase client `supabase.ts`, shadcn `utils.ts`)
- **Session**: creating a bill signs the organizer in anonymously, in the browser (`src/lib/signIn.ts`), because Supabase limits sign-ins per IP address. With `NEXT_PUBLIC_TURNSTILE_SITE_KEY` set, it first gets a Cloudflare Turnstile token (`src/lib/turnstile.ts`), loaded only then. The server keeps the session in `httpOnly` cookies (`startSession`) and `src/proxy.ts` renews it. Read and write data only through `sessionClient()`; never share a client between requests. The view link signs nobody in: it reads only through `view_bill_by_code`, which returns what `view_bill` builds: what a participant may see. A new column shows there only if you add it to `view_bill`.
- **Languages**: every text a person reads lives in both `src/dictionaries/es.ts` (es-CL, the default) and `en.ts`; `es.ts` decides which texts exist, and `pnpm typecheck` fails when `en.ts` lacks one. Server components call `getDictionary()` (`src/lib/language.ts`) and pass the texts to client components as props, by convention `t`. `src/utils/text.ts` fills gaps and picks plurals; money goes through `formatCurrency(amount, t.locale)`. The link preview (`src/lib/linkPreview.ts`) is always Spanish.
- **View link page**: `SummaryView` picks a participant, `Receipt` prints the bill or their part, `ShareBar` says what they owe. The pick is in the address by id (`?p=<participant_id>`, never a name: logs keep addresses), and the chips are a GET form, so it works before the page's JavaScript is there.
- **Edit screen**: `BillEditor` holds a `createBillStore()` (`src/lib/billStore.ts`): every change goes through it, shows at once and is saved behind, in order. New items and participants get their id in the browser, so they can be used before the server has them. Fields use `useField` (checked and saved when left) and `moveOnEnter` (`src/lib/fields.ts`); the field bar only sends an Enter. Move the focus inside the event handler, never in an effect or after an `await`: an iPhone closes the keyboard otherwise.
- **Loading**: no `loading.tsx`, and no `<Suspense>` before a page knows its bill exists. With them Next sends 200 first: the 404, the 307 and 308 redirects and, for browsers, the preview tags in `<head>` are lost. Between pages, `Loading` (in the root layout) covers the page being left with the next one's skeleton: link with `PageLink`, and call `useWait()` before a `router.push`. For a page opened from outside, `soon()` streams a skeleton only for what is read after the status is known. A failed read throws, for `src/app/error.tsx`; only `billNotFound` is a 404.
- **Types**: Shared TypeScript types in `src/types/`
- **Tests**: Co-located with source using `*.test.ts(x)` naming, setup in `src/test/`

## Data Model

Domain terms are defined in `GLOSSARY.md`; use them in code, tickets and UI copy. Hard-to-reverse decisions are recorded in `docs/adr/`.

- **Bill**: has many Items
- **Item**: belongs to a Bill, assigned to one or more Participants
- **Participant**: belongs to a Bill
- **Item discount**: `discount_percentage` or `discount_amount`, off the whole line; both null for none
- **Bill discount**: the same two on the bill, and `discount_cap` for a percentage; off what the items cost after their own discounts
- **Payer** (`bills.payer_id`): one of the bill's own participants or null; the database clears it when they are removed
- **Split** (`items.split`): how an item is split among its assignees. `equal`; `units`, by how many of the quantity each had (`item_participants.units`); or `portions`, each one of the quantity equally among its own people (`item_participants.portions`, the numbers of those each shared, from 1). `set_item_participants` saves all of it together, all or nothing. The app and `view_bill` carry `units` only for whoever had other than one. Read it through `src/utils/split.ts`
- **Quantity lowered after splitting**: units and portions beyond it stay in the database and split the cost in proportion; the edit screen says how many are too many. Never drop them
- **Payment link and transfer details** (`participants.payment_link`, `transfer_*`): how to pay a participant back, personal data. They belong to the participant, not the bill, so they never show under another payer's name; `view_bill` gives only the payer's, as `payment`. Never put them in a log, an error, a URL or the link preview. `src/utils/payment.ts` checks each one, on the field and on the server, and `transferBlock` builds what "Copiar datos" copies
- **Settled** (`participants.settled_amount`): their share when the organizer marked them, null for not. `isSettled` and `stillOwed` compare it with the share they have now; the payer's own is ignored

A bill lives at `/b/<code>` and `/b/<code>/edit`; build every link from `code`. `/bills/<share_token>`, sent before, redirects there for good: never remove it or `share_token`.

`calculateShares` (`src/utils/calculations.ts`) is the only place that adds up money; its comment has the order and the rounding. Every line it returns is meant to be printed: never negative, and adding up to the share.

Amounts are integers in the currency's smallest unit (for CLP, the peso) and are named for what they are: `price`, `total`.

## Key Conventions

- Read `DESIGN.md` before any interface work: its tokens, contrast pairs and illustration rules apply to every screen
- Build screens from `PageShell` and `src/components/ui/` (`Button`, `Input`, `WrappingInput`, `Select`, `NumberInput`, `Chip`, `ErrorMessage`, `Warning`), with DESIGN.md's colors and its text styles (`type-*` in `globals.css`). `pnpm lint` rejects Tailwind's own palette, colors written by hand, `text-xs` and `opacity-*`
- Server components by default, `'use client'` only when needed
- API routes in `src/app/api/`
- Server actions (`src/actions/`) return an `ActionResult`, whose `error` is a key of the dictionaries' `errors` (an unplanned error goes through `failed()`, which logs it), never throw, and never call `redirect` or `revalidatePath`: the caller decides what the person sees next
- Shared types in `src/types/`
- Path alias `@/*` maps to `src/*`
- Vitest for unit/integration tests with jsdom environment

### Prefixed Primary Keys

Every table uses a primary key named `<table>_id` (not just `id`). This makes joins with the `USING` keyword unambiguous and keeps column names self-documenting.

```sql
-- correct
create table public.bills (
  bill_id uuid primary key default gen_random_uuid(),
  ...
);

-- wrong — too generic
create table public.bills (
  id uuid primary key ...
);
```

TypeScript row types (generated from the DB) will therefore expose `bill_id`, `item_id`, `participant_id`, etc. — never a bare `id`.

### Supabase Declarative Schema

Schema is managed declaratively via SQL files in `supabase/schemas/`, numbered for load order:

```
supabase/schemas/
  01_tables.sql       — table definitions
  02_constraints.sql  — unique indexes, check constraints, FK indexes
  03_rls.sql          — Row-Level Security policies: only a bill's organizer reads or changes it and what is under it
  04_functions.sql    — functions; `view_bill_by_code` is what the view link reads, with no session; `view_bill` builds it, and leads an old address to its code
```

`supabase/schemas/` is the default declarative schema directory for the CLI v3 pg-delta engine, so `supabase db schema declarative sync` treats these files as the source of truth.

**Workflow for schema changes:**

1. Edit the relevant file(s) in `supabase/schemas/`
2. Generate a migration: `pnpm db:diff <name>`
   - This diffs the schema files against the migrations baseline and writes a migration to `supabase/migrations/`
   - **Renames are written by hand** (`alter … rename`): the differ reads one as a drop and a create, which deletes the data. Then `pnpm db:diff check` must say "No schema changes found".
3. Reset local DB to verify the migration applies cleanly: `pnpm db:reset`
4. Regenerate TypeScript types: `pnpm gen-types`

Migration files in `supabase/migrations/` are committed to git. On merge to main, `.github/workflows/deploy-db.yml` applies the new ones to production; nobody pushes them by hand. Vercel deploys the code on the same merge, so for a minute or two either can be ahead; that is accepted for now.

> **Note:** Check that RLS policy changes made it into the generated migration. The old `migra` differ dropped them; pg-delta should include them, but verify before committing.

## Agent Docs

- **Issue tracker**: GitHub Issues for `figarrido/splitner`, using the `gh` CLI. See `docs/agents/issue-tracker.md`.
- **Triage labels**: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`, plus `tracking` for parent issues. See `docs/agents/triage-labels.md`.
- **Domain docs**: single context, `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
