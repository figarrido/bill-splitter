# Coding Conventions

**Analysis Date:** 2026-02-23

## Naming Patterns

**Files:**
- React components: PascalCase (e.g., `BillForm.tsx`, `ItemList.tsx`)
- Utility/lib files: camelCase (e.g., `calculations.ts`, `supabase.ts`)
- Test files: `*.test.ts` or `*.test.tsx` (co-located with source)
- Page components: lowercase with hyphens (Next.js convention, e.g., `page.tsx`)
- API route folders: lowercase with hyphens in `src/app/api/`

**Functions:**
- camelCase for all functions
- Exported utility functions: concise names (e.g., `cn()`, `splitItem()`, `calcBillSummary()`)
- Server actions: descriptive names in separate action files (e.g., `createBill()`, `addItem()`)

**Variables:**
- camelCase for constants and variables
- Database column names: snake_case with prefixed primary keys (e.g., `bill_id`, `person_id`, `price_cents`)
- Tailwind class names: use standard Tailwind utility classes with no custom names

**Types:**
- PascalCase for all type names
- Interface/type prefixes: no prefix (not `I*` or `T*`)
- Database row types: match table names (e.g., `Bill`, `Item`, `Person`, `ItemPerson`)
- Application-level types: descriptive names (e.g., `ItemWithAssignees`, `PersonTotal`, `BillSummary`, `ActionResult`)
- Input types: `*Input` suffix (e.g., `CreateBillInput`, `AddItemInput`, `SetAssigneesInput`)

## Code Style

**Formatting:**
- No explicit Prettier config — uses Tailwind CSS 4 + Next.js defaults
- 2-space indentation (default)
- Semicolons required (enforced by ESLint)
- Single quotes in JavaScript/TypeScript (Prettier default)
- Double quotes in JSX attribute values

**Linting:**
- ESLint 9 with flat config in `eslint.config.mjs`
- Enforces Next.js core web vitals and TypeScript strict rules
- Type-checked rules enabled via `projectService: true` in `tsconfig.json`
- Strict accessibility checks (jsx-a11y) — all ARIA and semantic HTML patterns enforced

**Key Rules Enforced:**
- `eqeqeq: ["error", "always", { null: "ignore" }]` — Use `===` except for null checks
- `no-console: ["warn", { allow: ["warn", "error"] }]` — Only `console.warn()` and `console.error()` in production code
- `curly: ["error", "all"]` — All blocks must have braces, even single-line
- `prefer-const: "error"` — Use `const` over `let` where possible
- `no-var: "error"` — No `var` declarations
- `object-shorthand: "error"` — Use shorthand object syntax (e.g., `{ name }` not `{ name: name }`)
- `prefer-template: "error"` — Use template literals over string concatenation

**React-Specific:**
- `react/self-closing-comp: "error"` — Self-close components with no children
- `react/jsx-boolean-value: ["error", "never"]` — Write `disabled` not `disabled={true}`
- `react/jsx-curly-brace-presence: ["error", { props: "never", children: "never" }]` — Remove unnecessary braces in JSX
- `react/jsx-no-useless-fragment: ["error", { allowExpressions: true }]` — No unnecessary fragments
- `react/hook-use-state: "error"` — Enforce correct `useState` hook patterns
- `react/jsx-no-leaked-render: "error"` — Prevent accidental rendering of falsy values

**TypeScript-Specific:**
- `@typescript-eslint/consistent-type-imports: ["error", { prefer: "type-imports", fixStyle: "inline-type-imports" }]` — Type imports use `import type` syntax
- `@typescript-eslint/no-unused-vars: ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }]` — Unused parameters prefixed with `_` are allowed
- `@typescript-eslint/no-floating-promises: ["error", { ignoreVoid: true }]` — Fire-and-forget promises allowed via `void` prefix
- `@typescript-eslint/restrict-template-expressions: ["error", { allowNumber: true, allowBoolean: true }]` — Numbers and booleans allowed in template strings

**Import Organization:**
- Order enforced by ESLint `import/order` rule:
  1. Builtin modules (`path`, `fs`, etc.)
  2. External packages (`react`, `next`, `@supabase/*`)
  3. Internal absolute paths (`@/*` path aliases)
  4. Parent directory imports (`../`)
  5. Sibling imports (same directory)
  6. Index imports
  7. Type imports (separate section)
- Alphabetized within each group (case-insensitive)
- Blank lines between groups

**Path Aliases:**
- `@/*` maps to `src/*` (configured in `tsconfig.json`)
- Use path alias for all internal imports for cleaner, unambiguous references

## Error Handling

**Patterns:**
- Server actions return `ActionResult<T>` type: `{ ok: true; data: T } | { ok: false; error: string }`
- Client-side errors logged via `console.error()` (only allowed logging method)
- Database errors wrapped in action responses with user-friendly messages
- No runtime error assertions — validation happens at the schema/type level

## Logging

**Framework:** `console` only

**Patterns:**
- `console.error()` for error conditions (only production-safe logging)
- `console.warn()` for warnings or unexpected but non-critical states
- No `console.log()` in production code
- Avoid logging sensitive data (no API keys, tokens, or PII)

## Comments

**When to Comment:**
- Documentation at module/function level (JSDoc style)
- Complex algorithms that aren't self-explanatory
- Non-obvious business logic (e.g., rounding strategy, deterministic ordering)
- Workarounds or intentional limitations

**JSDoc/TSDoc:**
- Used in `src/types/index.ts` for exported types and complex objects
- Format: `/** Description */` above type/function
- Include parameter and return descriptions for critical utilities
- Example from codebase:
  ```typescript
  /**
   * An item enriched with the list of person IDs assigned to it.
   * Used in the bill editor and for summary calculation.
   */
  export type ItemWithAssignees = Item & {
    assignee_ids: string[];
  };
  ```

## Function Design

**Size:** Functions should be small and focused (< 50 lines typical)

**Parameters:**
- Destructure objects in function signatures when possible
- Use type annotations for all parameters
- Avoid optional parameters in favor of overloads or separate functions

**Return Values:**
- Explicitly typed return values (no implicit `any`)
- Use discriminated unions for error handling (e.g., `ActionResult<T>`)
- Server actions return wrapped results, not thrown errors

## Module Design

**Exports:**
- Named exports for utilities and types (no default exports, except React components and page files)
- Export types explicitly: `export type *` for type-only exports
- Group related exports together

**Barrel Files:**
- `src/types/index.ts` is a barrel file — re-exports database types and app types
- Single source of truth for type definitions

**Server Components vs Client Components:**
- Default to Server Components in `src/app/` routes
- Add `'use client'` only when interactivity needed (forms, event handlers, hooks)
- Placement: at the top of the file before any imports

**File Organization in `src/`:**
- `src/app/` — Next.js routes and pages
- `src/components/` — Reusable React components
- `src/lib/` — Utilities, clients, pure functions
- `src/types/` — Shared TypeScript type definitions
- `src/test/` — Test configuration and setup

## Database & Model Patterns

**Primary Keys:**
- Every table uses prefixed primary key: `<table>_id` (not generic `id`)
- Example: `bills.bill_id`, `items.item_id`, `people.person_id`
- TypeScript types inherit these names from generated `database.types.ts`

**Integer Cents:**
- All prices stored as `price_cents: number` (integers, no decimals)
- Prevents floating-point rounding errors in calculations

## Test Code Overrides

In `**/*.test.ts`, `**/*.test.tsx`, `src/test/**`:
- Unsafe type assertions allowed (`@typescript-eslint/no-unsafe-assignment`, `@typescript-eslint/no-unsafe-call` disabled)
- Non-null assertions allowed
- Console logging allowed for test diagnostics

---

*Convention analysis: 2026-02-23*
