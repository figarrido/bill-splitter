# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A web app for splitting bills by item. Users can add a bill, list its items with prices, assign each item to one or more people, and see how much each person owes.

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
```

## Architecture

- **App Router**: Routes live in `src/app/`
- **Components**: Reusable UI components in `src/components/` (shadcn/ui components in `src/components/ui/`)
- **Lib**: Utilities and clients in `src/lib/` (Supabase client, shadcn utils)
- **Types**: Shared TypeScript types in `src/types/`
- **Tests**: Co-located with source using `*.test.ts(x)` naming, setup in `src/test/`

## Data Model

- **Bill**: has many Items
- **Item**: belongs to a Bill, assigned to one or more People
- **Person**: participates in a Bill

## Key Conventions

- Server components by default, `'use client'` only when needed
- API routes in `src/app/api/`
- Shared types in `src/types/`
- Path alias `@/*` maps to `src/*`
- Vitest for unit/integration tests with jsdom environment
