# Technology Stack

**Analysis Date:** 2026-02-23

## Languages

**Primary:**
- TypeScript 5.x - All source code, strict mode enabled
- JavaScript (JSX/TSX) - React components, configuration files
- SQL - Database schema and migrations (PostgreSQL)

## Runtime

**Environment:**
- Node.js 22.13.1
- Next.js 16.1.6 (App Router)

**Package Manager:**
- pnpm 9.15.4
- Lockfile: `pnpm-lock.yaml` (present)

## Frameworks

**Core:**
- Next.js 16.1.6 - Full-stack framework with App Router for pages and API routes
- React 19.2.3 - UI library for components
- React DOM 19.2.3 - DOM rendering

**Styling:**
- Tailwind CSS 4 - Utility-first CSS framework
- @tailwindcss/postcss 4 - PostCSS integration for Tailwind
- shadcn 3.8.5 - Component library built on Radix UI
- clsx 2.1.1 - Conditional class name utility
- tailwind-merge 3.5.0 - Merge Tailwind classes intelligently

**UI Components:**
- radix-ui 1.4.3 - Unstyled, accessible component primitives
- lucide-react 0.575.0 - Icon library
- class-variance-authority 0.7.1 - Component variant management

**Testing:**
- Vitest 4.0.18 - Unit/integration test runner (jsdom environment)
- @testing-library/react 16.3.2 - React component testing utilities
- @testing-library/jest-dom 6.9.1 - Jest DOM matchers
- jsdom 28.1.0 - DOM implementation for Node.js

**Build & Development:**
- TypeScript 5 - Static type checking
- ESLint 9 - Code linting (flat config)
- @typescript-eslint/parser 8.56.0 - TypeScript parser for ESLint
- @typescript-eslint/eslint-plugin 8.56.0 - TypeScript rules for ESLint
- eslint-config-next 16.1.6 - Next.js ESLint configuration
- eslint-plugin-react 7.37.5 - React linting rules
- eslint-plugin-react-hooks 7.0.1 - React hooks linting rules
- eslint-plugin-jsx-a11y 6.10.2 - Accessibility rules for JSX
- eslint-plugin-import 2.32.0 - Import/export linting rules
- @vitejs/plugin-react 5.1.4 - Vite React plugin (used by Vitest)
- PostCSS 4 (via @tailwindcss/postcss) - CSS preprocessing

## Key Dependencies

**Critical:**
- @supabase/supabase-js 2.97.0 - Supabase JavaScript client for database, auth, and real-time features

**Infrastructure:**
- next 16.1.6 - Server and client rendering, API routes, deployment
- react, react-dom - Component framework
- tailwindcss - Styling system

## Configuration

**Environment:**
- Development: `.env.local` (Git-ignored)
- Example: `.env.local.example` (committed) - Template for required variables
- Production: Variables set on deployment platform

**Key Environment Variables:**
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL (public, safe for browser)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase anonymous key (public, safe for browser)

**Build Configuration:**
- `next.config.ts` - Next.js configuration (minimal, empty)
- `tsconfig.json` - TypeScript configuration with:
  - Target: ES2017
  - Strict mode enabled
  - Path alias: `@/*` maps to `src/*`
  - Module: esnext, bundler resolution
- `postcss.config.mjs` - PostCSS configuration for Tailwind CSS
- `vitest.config.ts` - Test runner configuration with:
  - Environment: jsdom
  - Setup files: `src/test/setup.ts`
  - Path alias: `@` maps to `src/`
- `eslint.config.mjs` - Linting configuration with:
  - Next.js defaults (core-web-vitals, TypeScript)
  - TypeScript strict + stylistic rules
  - React best practices (no prop-types, hooks, accessibility)
  - Import ordering and cycle detection
  - Accessibility (jsx-a11y) strict rules
  - Test file exceptions (allow unsafe operations, no console errors)

## Platform Requirements

**Development:**
- Node.js 22+ (22.13.1 confirmed)
- pnpm 9+ (9.15.4 confirmed)
- Supabase CLI for local development (`supabase start`, `supabase db reset`)
- PostgreSQL 17 (via Supabase local)

**Production:**
- Node.js 22+ runtime
- Deployment platform supporting Next.js (Vercel, self-hosted, etc.)
- Supabase hosted instance or alternative PostgreSQL database
- Environment variables set for Supabase connection

**Database:**
- PostgreSQL 17 (major_version in supabase/config.toml)
- Local development: Supabase CLI with local PostgreSQL
- Production: Supabase hosted PostgreSQL instance

---

*Stack analysis: 2026-02-23*
