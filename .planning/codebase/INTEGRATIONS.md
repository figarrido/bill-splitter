# External Integrations

**Analysis Date:** 2026-02-23

## APIs & External Services

**Backend Database:**
- Supabase - PostgreSQL database with real-time, auth, and storage APIs
  - SDK/Client: `@supabase/supabase-js` v2.97.0
  - Connection: `src/lib/supabase.ts` initializes client with public key
  - Environment variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## Data Storage

**Databases:**
- Supabase PostgreSQL (hosted or local)
  - Connection: Browser-based via `@supabase/supabase-js` client
  - Authentication: Anonymous key (public, browser-safe)
  - No ORM - Direct API calls via Supabase client
  - Database URL: `http://127.0.0.1:54321` (local development)
  - Schema managed via declarative SQL: `supabase/schemas/01_tables.sql`, `supabase/schemas/02_constraints.sql`, `supabase/schemas/03_rls.sql`
  - Migrations tracked in `supabase/migrations/`

**File Storage:**
- Supabase Storage available but not currently integrated
  - Configuration present in `supabase/config.toml` (50 MiB file size limit)
  - S3 protocol support enabled
  - No application usage detected

**Caching:**
- None - Database queries executed directly from client/server components

## Authentication & Identity

**Auth Provider:**
- Supabase Auth (built into Supabase)
  - Implementation: Email/password authentication (enabled in config)
  - Configuration: `supabase/config.toml` auth section
  - Signup enabled: true
  - Email confirmations: disabled (can be enabled)
  - Session timeout: 1 hour JWT expiry
  - Refresh token rotation: enabled (10-second reuse interval)
  - Rate limiting: 30 sign-in/signup per 5 minutes per IP
  - MFA: not configured
  - OAuth/Social login: not currently enabled

## Monitoring & Observability

**Error Tracking:**
- None detected - No Sentry, LogRocket, or similar integration

**Logs:**
- Supabase Studio web interface available locally at `http://127.0.0.1:54323`
- Console logging via `console.warn` and `console.error` allowed (see `eslint.config.mjs`)
- Server logs via Next.js dev server

## CI/CD & Deployment

**Hosting:**
- Not detected in codebase - Typically deployed to Vercel, self-hosted Node, or other Next.js host
- Production deployment requires: Node.js runtime, environment variables, Supabase connection

**CI Pipeline:**
- None detected - No GitHub Actions, GitLab CI, or similar configured

## Environment Configuration

**Required Environment Variables:**

**Public (safe for browser):**
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL (example: `https://your-project.supabase.co`)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase anonymous key (example: `sb_publishable_...`)

**Development Setup:**
- `.env.local` - Local development variables (Git-ignored)
- `.env.local.example` - Template showing required variables
- Supabase CLI auto-generates local values when running `supabase start`

## Local Development Services

**Supabase Local Stack** (via `supabase start`):
- PostgreSQL database on port 54322
- Shadow database on port 54320 (for `db diff`)
- REST API on port 54321
- Supabase Studio UI on port 54323
- Email testing interface (Inbucket) on port 54324
- Analytics backend on port 54327
- Edge Runtime on port 8083

**Configuration:**
- `supabase/config.toml` - Complete local development setup
- Database version: PostgreSQL 17
- Schema files loaded from `supabase/schemas/` (01_tables, 02_constraints, 03_rls)
- Migrations auto-loaded from `supabase/migrations/`
- Seed file: `supabase/seed.sql`

## Webhooks & Callbacks

**Incoming:**
- None configured

**Outgoing:**
- None detected

## Database Schema

**Key Tables:**
- Declaratively managed via SQL files in `supabase/schemas/`
- Row-level security (RLS) policies defined in `supabase/schemas/03_rls.sql`
- Prefixed primary keys (e.g., `bill_id`, `item_id`, `person_id`)
- TypeScript types auto-generated from schema: `src/types/database.types.ts`
  - Generated via: `pnpm gen-types`
  - Uses Supabase CLI type generator

## API Endpoints

**Supabase REST API:**
- Auto-exposed for public and graphql_public schemas
- Max 1000 rows per request (configurable in config.toml)
- Base URL: `http://127.0.0.1:54321` (local)
- Full CRUD operations via Supabase client methods

**Next.js API Routes:**
- Available at `src/app/api/` (App Router)
- No third-party API integrations detected
- Can be used for backend logic, middleware, webhooks

---

*Integration audit: 2026-02-23*
