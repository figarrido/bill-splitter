# Splitner

Split a restaurant or bar bill **by item — fast.**

Entering items is keyboard-driven: type a name, `Tab` to the price, `Enter` to
save and open a fresh row. Assign each item to the participants who had it, add a
tip, and share a read-only summary link — no login required. Built for the
common case where one person pays the whole bill upfront and needs to know what
everyone owes.

CLP only for now: a price is a whole number of the currency's smallest unit, which for CLP is the peso.

## Features

- **Keyboard-driven item entry** — `Tab`/`Enter` flow; typing the same
  name + price again increments quantity instead of adding a duplicate row.
- **Live totals while editing** — running subtotal, tip, and total pinned in a
  sticky footer so you can check your input against the paper receipt.
- **Per-item assignment** — add participants by name, then toggle chips to
  assign each item to one or more of them; splits equally among assignees, by
  how many units each had, or each portion among its own people.
- **Discounts** — a percentage or a fixed amount, off one item or off the whole
  bill; the bill's percentage can have a cap ("30% off, up to $10.000").
- **Proportional tip** — percentage-based (default 10%), on the subtotal before
  discounts, distributed by each participant's subtotal so heavier orders carry more of the tip.
- **Unassigned-item guard** — items with no one assigned are flagged with a
  warning that says how much is still to split, so nothing falls through the cracks.
- **Who paid** — mark the participant who paid the venue; everyone else's share is
  rounded to the nearest peso and the payer takes the difference.
- **How to pay them back** — the payer's transfer details, copied as one block for a bank
  app or one by one, and a payment link; all optional, and shown on the summary.
- **Your bills** — the home page lists the bills created in this browser; an
  anonymous session, with no account, remembers them.
- **Shareable summary** — read-only per-participant breakdown at a short
  `/b/<code>` address; copy the link with one click.

## Tech Stack

- **Next.js 16** (App Router) + **React 19**
- **TypeScript**
- **Tailwind CSS 4** + **shadcn/ui** (Radix primitives)
- **Supabase** (PostgreSQL)
- **Vitest** for unit tests
- **pnpm**

## Getting Started

**Prerequisites:** Node 22+ and pnpm. The [Supabase CLI](https://supabase.com/docs/guides/local-development) (v3) is a dev dependency, so `pnpm install` brings it. Local Supabase runs on its experimental stack backend: each worktree/branch gets its own database and ports, using Docker if it's running and native processes otherwise.

```bash
# 1. Install dependencies
pnpm install

# 2. Start local Supabase (prints your local API URL + keys)
pnpm exec supabase start

# 3. Create your env file and paste in the URL + anon key from `pnpm exec supabase status --env`
cp .env.local.example .env.local

# 4. Apply migrations to the local database
pnpm db:reset

# 5. (Optional) Regenerate TypeScript types from the schema
pnpm gen-types

# 6. Run the dev server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

### Scripts

```bash
pnpm dev            # dev server
pnpm build          # production build
pnpm test           # run tests once
pnpm test:watch     # tests in watch mode
pnpm lint           # eslint
pnpm typecheck      # TypeScript compiler, no output files

pnpm db:reset       # drop, re-apply all migrations, reseed local DB
pnpm db:diff <name> # generate a migration from supabase/schemas/ changes (declarative sync)
pnpm gen-types      # regenerate src/types/database.types.ts
```

## Project Structure

```
src/
  actions/     server actions — Supabase data access (bill, item, participant)
  app/         App Router routes:
                 /                          home: create a bill
                 /b/[code]                   read-only summary
                 /b/[code]/edit              editor
                 /bills/[share_token]        addresses sent before: redirect to /b/[code]
  components/  React components (shadcn/ui in components/ui/)
  lib/         Supabase client + shadcn utils
  utils/       pure calculation & formatting functions
  types/       shared types + generated database.types.ts
supabase/
  schemas/     declarative SQL — source of truth (tables, constraints, RLS)
  migrations/  generated from schema diffs; committed and deployed
```

## Further Reading

- **[CLAUDE.md](./CLAUDE.md)** — conventions, architecture, and the declarative
  schema workflow.
