# Testing Patterns

**Analysis Date:** 2026-02-23

## Test Framework

**Runner:**
- Vitest 4.0.18
- Config: `vitest.config.ts`
- Environment: jsdom (for React component testing)
- Setup file: `src/test/setup.ts`

**Assertion Library:**
- Vitest built-in (compatible with Jest assertions)
- Testing Library React for component testing (`@testing-library/react@16.3.2`)
- Testing Library jest-dom matchers (via `src/test/setup.ts`)

**Run Commands:**
```bash
pnpm test              # Run all tests once (Vitest run mode)
pnpm test:watch       # Watch mode — rerun on file changes
pnpm test:ui          # UI mode — interactive test dashboard
pnpm vitest run src/path/to/test.test.ts  # Run single test file
```

## Test File Organization

**Location:**
- Co-located with source: test files live in same directory as source
- Test setup files in `src/test/`

**Naming:**
- Format: `*.test.ts` or `*.test.tsx` (not `.spec.ts`)
- Example: `src/lib/calculations.test.ts` (test for `src/lib/calculations.ts`)

**Structure:**
```
src/
├── lib/
│   ├── calculations.ts
│   ├── calculations.test.ts    ← co-located
│   ├── supabase.ts
│   └── utils.ts
├── test/
│   ├── setup.ts                ← global setup
│   └── smoke.test.ts           ← infrastructure test
└── types/
    └── index.ts
```

## Test Structure

**Suite Organization:**
```typescript
import { describe, it, expect } from "vitest";

describe("calculations", () => {
  describe("splitItem", () => {
    it("splits evenly among assignees", () => {
      // Arrange
      const price = 1000; // $10.00 in cents
      const count = 3;

      // Act
      const result = splitItem(price, count);

      // Assert
      expect(result).toEqual([334, 333, 333]); // remainder to first
    });

    it("handles single assignee", () => {
      expect(splitItem(1000, 1)).toEqual([1000]);
    });

    it("handles zero price", () => {
      expect(splitItem(0, 5)).toEqual([0, 0, 0, 0, 0]);
    });
  });

  describe("calcBillSummary", () => {
    // More test suites...
  });
});
```

**Patterns:**
- Use `describe()` to group related tests by function/module
- Use `it()` for individual test cases (readable test names)
- Follow AAA pattern: Arrange → Act → Assert (comments optional for clarity)
- One assertion per test (or closely related assertions for state)

## Mocking

**Framework:** Vitest built-in mocking via `vi`

**Patterns:**
```typescript
import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";

describe("Supabase client", () => {
  beforeEach(() => {
    // Set up mocks before each test
    vi.clearAllMocks();
  });

  it("mocks database query", async () => {
    const mockSelect = vi.fn().mockResolvedValue({
      data: [{ bill_id: "1", name: "Test Bill" }],
      error: null,
    });

    // Mock the Supabase client
    vi.mock("@/lib/supabase", () => ({
      supabase: {
        from: () => ({
          select: mockSelect,
        }),
      },
    }));

    // Test code...
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });
});
```

**What to Mock:**
- External API calls (Supabase queries)
- HTTP requests
- Browser APIs (localStorage, fetch)
- Expensive operations (file I/O, heavy computation)

**What NOT to Mock:**
- Pure calculation functions (test them directly)
- Component rendering logic (test actual behavior)
- Type definitions
- Constants and configuration values

## Fixtures and Factories

**Test Data:**
```typescript
// Create reusable test fixtures
const mockBill = {
  bill_id: "test-bill-1",
  name: "Dinner",
  share_token: "share-token-123",
  created_at: "2026-02-23T00:00:00Z",
};

const mockItems = [
  {
    item_id: "item-1",
    bill_id: "test-bill-1",
    name: "Pizza",
    price_cents: 2000,
    created_at: "2026-02-23T00:00:00Z",
  },
  {
    item_id: "item-2",
    bill_id: "test-bill-1",
    name: "Drinks",
    price_cents: 500,
    created_at: "2026-02-23T00:00:00Z",
  },
];

// Use in tests
describe("Bill calculations", () => {
  it("sums item prices", () => {
    const total = mockItems.reduce((sum, item) => sum + item.price_cents, 0);
    expect(total).toBe(2500);
  });
});
```

**Location:**
- Inline in test file for simple fixtures
- Extracted to `src/test/fixtures.ts` for shared fixtures used across multiple test files
- Factory functions for dynamic test data generation

## Coverage

**Requirements:** Not enforced in MVP (no coverage threshold configured)

**View Coverage:**
```bash
pnpm vitest run --coverage
```

**Future Plan:**
- Phase 7 (Testing phase) will add coverage thresholds via Vitest config
- Target: 80%+ for critical paths (calculations, data layer)
- Component and E2E tests to follow

## Test Types

**Unit Tests:**
- Scope: Individual pure functions
- Examples: `calculations.test.ts` — `splitItem()`, `calcBillSummary()` logic
- Approach: No database, no network, fast execution
- File pattern: `src/lib/calculations.test.ts`, `src/lib/validators.test.ts`

**Integration Tests:**
- Scope: Server actions + Supabase interaction
- Planned for Phase 3 (Data Layer) and Phase 5
- Approach: Use Supabase test client or mock entire response layer
- File pattern: `src/app/actions/*.test.ts`

**Component Tests:**
- Scope: Reusable UI components
- Planned for Phase 4 (Core UI Components)
- Approach: Render with Testing Library React, test user interactions
- File pattern: `src/components/*.test.tsx`
- Example:
  ```typescript
  import { render, screen, fireEvent } from "@testing-library/react";
  import { ItemForm } from "@/components/ItemForm";

  describe("ItemForm", () => {
    it("submits item data on form submit", async () => {
      const onSubmit = vi.fn();
      render(<ItemForm onSubmit={onSubmit} />);

      fireEvent.change(screen.getByLabelText("Item name"), {
        target: { value: "Pizza" },
      });
      fireEvent.change(screen.getByLabelText("Price"), {
        target: { value: "2000" },
      });
      fireEvent.click(screen.getByRole("button", { name: /add/i }));

      expect(onSubmit).toHaveBeenCalledWith({
        name: "Pizza",
        price_cents: 2000,
      });
    });
  });
  ```

**E2E Tests:**
- Not in MVP scope
- Planned for future phases
- Approach: Playwright or Cypress for full user workflows

## Common Patterns

**Async Testing:**
```typescript
import { vi, describe, it, expect } from "vitest";

describe("Async operations", () => {
  it("resolves async data", async () => {
    const result = await fetchBillData("bill-id");
    expect(result).toBeDefined();
  });

  it("handles async errors", async () => {
    await expect(fetchBillData("invalid-id")).rejects.toThrow(
      "Bill not found"
    );
  });
});
```

**Error Testing:**
```typescript
describe("Error handling", () => {
  it("throws on invalid input", () => {
    expect(() => splitItem(-100, 3)).toThrow("Price must be non-negative");
  });

  it("action returns error response on failure", async () => {
    const result = await createBill({ name: "" }); // Invalid input

    expect(result.ok).toBe(false);
    expect(result.error).toContain("Name is required");
  });
});
```

**Mocking Module Exports:**
```typescript
import { vi, describe, it, expect, beforeEach } from "vitest";

describe("With mocked module", () => {
  beforeEach(() => {
    vi.mock("@/lib/supabase", () => ({
      supabase: {
        from: vi.fn(() => ({
          select: vi.fn(),
          insert: vi.fn(),
        })),
      },
    }));
  });

  it("uses mocked supabase", () => {
    // Test code using mocked supabase...
  });
});
```

## Test Setup

**Global Setup (`src/test/setup.ts`):**
```typescript
import "@testing-library/jest-dom/vitest";
```

This imports Testing Library jest-dom matchers (e.g., `toBeInTheDocument()`, `toBeVisible()`) for component assertions.

**Vitest Config (`vitest.config.ts`):**
- Environment: `jsdom` (browser-like DOM for React testing)
- Setup files: `["./src/test/setup.ts"]`
- Path alias: `@` resolves to `src/`
- React plugin for JSX support

## Test Execution in CI/CD

**Commands in `package.json`:**
- `pnpm test` — CI-friendly (runs once, exits with status)
- `pnpm lint` — Run ESLint (catches type/style issues)
- `pnpm build` — Full build validation (catches TypeScript errors)

**Pre-commit Hook:**
- Not yet configured (available for future phases)
- Can be added via `husky` + `lint-staged` to auto-lint staged files

## Testing Best Practices (Planned)

From `plans/01-mvp.md` Phase 7:
1. **Calculations**: Full coverage of `splitItem()` and `calcBillSummary()` including edge cases (rounding, zero prices, unassigned items)
2. **Type guards**: Validate input/output types in actions
3. **API routes**: Test with Supabase test client
4. **Component interactions**: Test form submissions, checkbox assignments, share button functionality
5. **Integration paths**: Create bill → add items → assign people → view summary

---

*Testing analysis: 2026-02-23*
