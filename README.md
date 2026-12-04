# Bill Splitter

Split a restaurant or bar bill **by item — fast.**

Entering items is keyboard-driven: type a name, `Tab` to the price, `Enter` to
save and open a fresh row. Assign each item to the people who shared it, add a
tip, and share a read-only summary link — no login required. Built for the
common case where one person pays the whole bill upfront and needs to know what
everyone owes.

CLP-first: prices are whole numbers (no decimals). Currency is a one-line change
in `src/utils/calculations.ts` (`LOCALE` / `CURRENCY`).

## Features

- **Keyboard-driven item entry** — `Tab`/`Enter` flow; typing the same
  name + price again increments quantity instead of adding a duplicate row.
- **Live totals while editing** — running subtotal, tip, and total pinned in a
  sticky footer so you can check your input against the paper receipt.
- **Per-item assignment** — add participants by name, then toggle chips to
  assign each item to one or more of them; splits equally among assignees.
- **Proportional tip** — percentage-based (default 10%), distributed by each
  person's subtotal so heavier orders carry more of the tip.
- **Unassigned-item guard** — items with no one assigned are flagged with a
  warning so nothing falls through the cracks.
- **Shareable summary** — read-only per-person breakdown at a `share_token`
  URL; copy the link with one click.
- **Recent bills** — home page lists your bills; delete cascades items,
  people, and assignments.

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

pnpm db:reset       # drop, re-apply all migrations, reseed local DB
pnpm db:diff <name> # generate a migration from supabase/schemas/ changes (declarative sync)
pnpm gen-types      # regenerate src/types/database.types.ts
```

## Project Structure

```
src/
  actions/     server actions — Supabase data access (bill, item, person)
  app/         App Router routes:
                 /                          home / recent bills
                 /bills/[share_token]        read-only summary
                 /bills/[share_token]/edit   editor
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
- **[.planning/](./.planning/)** — roadmap, milestones, and design docs.
