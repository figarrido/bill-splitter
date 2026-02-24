# Roadmap: Bill Splitter

## Overview

Starting from an existing DB schema and TS types, we build the full application in six phases. Phase 1 establishes the calculation and currency utilities that every other phase depends on. Phase 2 wires persistence: bill CRUD and share_token access. Phases 3 and 4 build the two core data-entry surfaces — item entry (with keyboard UX) and people/assignments. Phase 5 delivers the bill summary with per-person totals. Phase 6 completes the product with a home page, shareable links, and full read-only access.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [ ] **Phase 1: Calculation Foundation** - Pure logic layer: split math, tip math, currency utilities
- [ ] **Phase 2: Bill Persistence** - Create/read/delete bills stored in Supabase with share_token URLs
- [ ] **Phase 3: Item Entry** - Full item entry UX with keyboard flow, deduplication, running subtotal
- [ ] **Phase 4: People and Assignments** - Add participants, checkbox assignment matrix, unassigned warnings
- [ ] **Phase 5: Bill Summary** - Per-person totals with tip, shareable read-only view
- [ ] **Phase 6: Home Page** - Recent bills list, create CTA, complete product loop

## Phase Details

### Phase 1: Calculation Foundation
**Goal**: The mathematical core of the app is correct and tested — split logic, tip calculation, and currency formatting exist as pure utilities
**Depends on**: Nothing (first phase)
**Requirements**: ASGN-03, TIP-03, CURR-02
**Success Criteria** (what must be TRUE):
  1. Given a list of items with prices, quantities, and assignees, the calculation layer produces the correct per-person subtotal
  2. Given a bill subtotal and tip percentage, the calculation layer produces the correct proportional tip share per person (including integer remainder handling)
  3. Currency formatting is handled by a single utility function; changing locale requires editing one file
  4. All calculation logic has passing unit tests
**Plans**: 1 plan

Plans:
- [ ] 01-01-PLAN.md — TDD: calculatePersonSubtotals, calculateTipShares, formatCurrency with unit tests

### Phase 2: Bill Persistence
**Goal**: Users can create, view, and delete bills that are stored in Supabase and accessible by URL
**Depends on**: Phase 1
**Requirements**: BILL-01, BILL-03, BILL-04, TIP-01, CURR-01
**Success Criteria** (what must be TRUE):
  1. User can create a bill by entering a name and is redirected to the bill's edit page
  2. A bill created in one browser session is accessible in another session via its share_token URL
  3. User can delete a bill and it no longer appears or loads
  4. The bill page accepts a tip percentage (defaulting to 10%) and persists it
  5. Price input on the bill page accepts only whole numbers
**Plans**: TBD

### Phase 3: Item Entry
**Goal**: Users can build a bill's item list at speed — keyboard-driven flow with deduplication, quantity editing, and a live subtotal
**Depends on**: Phase 2
**Requirements**: ITEM-01, ITEM-02, ITEM-03, ITEM-04, ITEM-05, ITEM-06, ITEM-07, ITEM-08, TIP-02
**Success Criteria** (what must be TRUE):
  1. User can add an item (name + price) and it appears in the list with quantity defaulting to 1
  2. Pressing Tab moves focus from the name field to the price field; pressing Enter submits the row and opens a new empty row — hands never leave the keyboard
  3. Adding an item with the same name and price as an existing row increments that row's quantity instead of creating a duplicate
  4. The running subtotal and tip amount (in currency) update immediately as items are added or edited
  5. User can edit an existing item's name, price, or quantity inline, and can delete any item
**Plans**: TBD

### Phase 4: People and Assignments
**Goal**: Users can add participants and assign each item to the people who ordered it, with clear feedback on unassigned items
**Depends on**: Phase 3
**Requirements**: PEPL-01, PEPL-02, PEPL-03, ASGN-01, ASGN-02, SUMM-04
**Success Criteria** (what must be TRUE):
  1. User can add a participant by name; duplicate names within the same bill are rejected with an error
  2. User can remove a participant from the bill
  3. A checkbox matrix shows items as rows and participants as columns; checking a cell assigns that item to that person
  4. Any item with no checkboxes selected displays a visible warning on the matrix row
  5. The bill displays a summary-level warning when unassigned items exist, discouraging sharing until resolved
**Plans**: TBD

### Phase 5: Bill Summary
**Goal**: Every participant can see exactly what they owe — subtotal, tip share, and total — in a clean summary that is accessible to anyone with the link
**Depends on**: Phase 4
**Requirements**: SUMM-01, SUMM-02, SUMM-03
**Success Criteria** (what must be TRUE):
  1. The summary view lists each participant with their subtotal, tip share, and total owed
  2. User can copy a shareable link to the summary with a single click
  3. The summary link opens without authentication in any browser — no login required
**Plans**: TBD

### Phase 6: Home Page
**Goal**: The app has a complete navigable product loop — a home page that lists recent bills and lets users create new ones
**Depends on**: Phase 5
**Requirements**: BILL-02
**Success Criteria** (what must be TRUE):
  1. Home page loads and displays a list of recent bills with names and creation dates
  2. A "Create Bill" call-to-action on the home page creates a new bill and navigates to its edit page
  3. Navigating directly to the home page URL works without errors
**Plans**: TBD

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4 → 5 → 6

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Calculation Foundation | 0/1 | Not started | - |
| 2. Bill Persistence | 0/TBD | Not started | - |
| 3. Item Entry | 0/TBD | Not started | - |
| 4. People and Assignments | 0/TBD | Not started | - |
| 5. Bill Summary | 0/TBD | Not started | - |
| 6. Home Page | 0/TBD | Not started | - |
