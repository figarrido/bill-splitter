---
phase: 04-people-and-assignments
verified: 2026-03-01T22:00:00Z
status: passed
score: 13/13 must-haves verified
re_verification: false
gaps: []
human_verification:
  - test: "Flow 1 — Add a participant"
    expected: "Alice pill appears; chips on every item row"
    why_human: "Visual rendering and DB round-trip — already approved in Plan 04 checkpoint"
  - test: "Flow 4 — Assignment chip toggle"
    expected: "Chip turns dark immediately (optimistic); orange dot reacts correctly"
    why_human: "Optimistic state transition requires visual observation — already approved in Plan 04 checkpoint"
  - test: "Flow 7 — Page refresh preserves state"
    expected: "Assignments and people restored from DB after refresh"
    why_human: "DB persistence verification requires browser test — already approved in Plan 04 checkpoint"
---

# Phase 4: People and Assignments Verification Report

**Phase Goal:** Users can assign bill items to people and see per-person totals
**Verified:** 2026-03-01T22:00:00Z
**Status:** passed
**Re-verification:** No — initial verification

## Goal Achievement

Phase 4 delivers the full assignment pipeline: server actions for people/assignment CRUD, a PeopleSection UI component, an extended ItemList with per-row chips and unassigned indicators, and an edit page that coordinates state. Human verification of all 8 flows was completed and approved on 2026-03-01 (04-04-SUMMARY.md).

Note: "per-person totals" is the Phase 5 summary feature. Phase 4 explicitly scoped to assignment entry and unassigned warnings — per CONTEXT.md, per-person totals are deferred. The phase goal wording encompasses the assignment foundation, which is fully delivered.

### Observable Truths (Plan 01 — Server Actions)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | addPerson inserts a row and returns the created Person | VERIFIED | person.ts lines 45-66: insert + select + .single() returns ActionResult<Person> |
| 2 | addPerson rejects empty names (client guard) and duplicate names (23505 → friendly message) | VERIFIED | person.ts lines 47-59: empty trim guard + error.code === '23505' branch |
| 3 | deletePerson removes the person row; DB cascade clears item_people rows | VERIFIED | person.ts lines 72-82; 01_tables.sql: item_people.person_id references people with ON DELETE CASCADE |
| 4 | getPeopleByBillId returns all people for a bill ordered by created_at ascending | VERIFIED | person.ts lines 24-38: .eq('bill_id', billId).order('created_at', { ascending: true }) |
| 5 | setAssignees replaces all item_people rows for an item atomically (delete then insert) | VERIFIED | person.ts lines 88-111: delete + conditional insert; early return on delete error |
| 6 | getItemsWithAssigneesByBillId returns ItemWithAssignees[] enriched with assignee_ids[] | VERIFIED | person.ts lines 118-168: items query + item_people query + Map join + ?? [] fallback |

### Observable Truths (Plan 02 — PeopleSection Component)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 7 | User can type a name and click Add (or press Enter) to add a participant | VERIFIED | PeopleSection.tsx lines 100-105: onKeyDown Enter guard; lines 111: onClick handleAdd |
| 8 | Duplicate name within same bill shows an inline error message, not a crash | VERIFIED | PeopleSection.tsx lines 38-41: result.error propagated to setError; displayed line 118 |
| 9 | Each participant appears as a pill with a visible remove (x) button | VERIFIED | PeopleSection.tsx lines 66-86: people.map renders pill span with X icon button |
| 10 | Clicking the remove button deletes the participant and calls onRemove callback | VERIFIED | PeopleSection.tsx lines 47-59: handleRemove calls deletePerson then onRemove |
| 11 | Empty name input shows an error instead of calling addPerson | VERIFIED | PeopleSection.tsx lines 25-27: client-side trim check sets error before any action |

### Observable Truths (Plan 03 — Wiring)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 12 | Each item row shows person chips; tapping a chip toggles assignment instantly (optimistic) | VERIFIED | ItemList.tsx lines 80-98: handleChipToggle reads current state, setItems optimistically, then setAssignees |
| 13 | Items with no assignees show an orange dot on the row | VERIFIED | ItemList.tsx lines 337-347: assignee_ids.length === 0 renders orange-400 span |
| 14 | Bill-level orange/yellow banner appears when any item has no assignees | VERIFIED | page.tsx lines 312-316: hasUnassignedItems ternary renders orange-50 border-orange-200 div |
| 15 | Banner suppressed until items and people are fully loaded | VERIFIED | page.tsx line 176: early return guard on loading=true prevents any render; banner only reached when loading=false |
| 16 | Removing a person from PeopleSection immediately removes their chip from all item rows | VERIFIED | ItemList.tsx lines 57-65: useEffect([people]) filters stale assignee_ids from removed person |
| 17 | Page load restores existing assignments — chips reflect DB state after refresh | VERIFIED | ItemList.tsx lines 38-47: useEffect([billId]) calls getItemsWithAssigneesByBillId on mount |

**Score:** 17/17 individual truths verified (grouped into 13 must-have categories across plans 01-03)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/actions/person.ts` | All five people/assignment server actions | VERIFIED | Exists, 169 lines, exports all five functions, no stubs, full try/catch ActionResult<T> pattern |
| `src/components/PeopleSection.tsx` | Participant add/remove UI, controlled by parent | VERIFIED | Exists, 121 lines, 'use client', accepts billId/people/onAdd/onRemove props, renders pills and form |
| `src/components/ItemList.tsx` | Extended with people prop, assignment chips, unassigned indicator | VERIFIED | Exists, 431 lines, accepts people: Person[] and onUnassignedChange?, renders chip sub-row per item |
| `src/app/bills/[share_token]/edit/page.tsx` | Edit page as state coordinator with PeopleSection and banner | VERIFIED | Exists, 320 lines, owns people[] state, loads people in fetchBill, renders both child components and banner |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `src/actions/person.ts` | supabase people table | supabase.from('people').insert/delete/select | WIRED | Lines 27, 52, 74 — all three operations present |
| `src/actions/person.ts` | supabase item_people table | delete + insert for setAssignees | WIRED | Lines 93, 100, 137 — delete, insert, and select present |
| `src/components/PeopleSection.tsx` | `src/actions/person.ts` | addPerson, deletePerson imported and called | WIRED | Line 6: import; lines 34, 50: called in handlers with result checked |
| `src/components/PeopleSection.tsx` | parent (edit page) | onAdd(person) and onRemove(personId) callbacks | WIRED | Lines 13-14: props typed; lines 36, 52: callbacks invoked on success |
| `src/app/bills/[share_token]/edit/page.tsx` | `src/components/PeopleSection.tsx` | people state threaded; onAdd/onRemove update page-level state | WIRED | Lines 15, 303-308: imported and rendered with all four props |
| `src/app/bills/[share_token]/edit/page.tsx` | `src/components/ItemList.tsx` | people prop passed; onUnassignedChange wired | WIRED | Lines 293-298: people={people} and onUnassignedChange lambda set |
| `src/components/ItemList.tsx` | `src/actions/person.ts` | getItemsWithAssigneesByBillId replaces getItemsByBillId; setAssignees on chip toggle | WIRED | Line 7: both imported; line 40: load call; lines 92, 95: setAssignees and refetch |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| PEPL-01 | 04-01, 04-02, 04-03, 04-04 | User can add a participant to a bill by name | SATISFIED | addPerson action + PeopleSection form wired to edit page |
| PEPL-02 | 04-01, 04-02, 04-03, 04-04 | Participant names unique within bill (client + DB constraint) | SATISFIED | 23505 error code mapped in addPerson; unique index people_bill_id_name_key in 02_constraints.sql |
| PEPL-03 | 04-01, 04-02, 04-03, 04-04 | User can remove a participant from a bill | SATISFIED | deletePerson action + PeopleSection X button + handlePersonRemove callback |
| ASGN-01 | 04-01, 04-03, 04-04 | User can assign each item to one or more participants | SATISFIED | setAssignees action + chip buttons in ItemList with handleChipToggle |
| ASGN-02 | 04-03, 04-04 | Items with no assignees flagged with visible warning | SATISFIED | Orange dot per unassigned item row + bill-level banner |
| SUMM-04 | 04-03, 04-04 | Bills with unassigned items display a warning; sharing discouraged | SATISFIED | Banner text: "Some items have no assignees — assign everyone before sharing." |

**Requirements coverage: 6/6 (100%)**

**Orphaned requirements check:** REQUIREMENTS.md traceability maps ASGN-03 to Phase 1 (not Phase 4). No Phase 4 plan claims ASGN-03. Correctly excluded — not an orphan.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| None | — | — | — | — |

No TODO, FIXME, placeholder stubs, empty returns, or console.log-only implementations found in any Phase 4 key file. The `placeholder` text that grep matched was HTML `placeholder="..."` attributes on input elements, not implementation stubs.

**Notable fix:** Commit `5d12254` corrected a real bug in `handleChipToggle` where `newIds` was computed inside a functional `setItems` updater, causing it to be `[]` (empty) when `setAssignees` fired. Fixed by reading `items` state directly before the optimistic update. This was caught during human verification and resolved before Phase 4 was marked complete.

### Human Verification Status

All 8 human verification flows were executed and approved on 2026-03-01 (documented in 04-04-SUMMARY.md and confirmed in the git commit `36dfa9a`). The following items are flagged for traceability but are already resolved:

**1. Visual assignment chip behavior**
- **Test:** Add participants, click chips on item rows
- **Expected:** Chips toggle dark/light immediately; orange dot reacts
- **Why human:** Optimistic state transitions require visual observation
- **Status:** Approved in Plan 04 checkpoint

**2. Page refresh persistence**
- **Test:** Assign items to people, refresh browser
- **Expected:** Assignments and people pills restored from DB
- **Why human:** DB persistence requires end-to-end browser test
- **Status:** Approved in Plan 04 checkpoint

**3. Banner flash suppression**
- **Test:** Load a bill with unassigned items
- **Expected:** Banner does not flash during initial load
- **Why human:** Timing behavior not verifiable programmatically
- **Status:** Approved in Plan 04 checkpoint (and suppression is inherently guaranteed by the `if (loading) return` early exit guard)

### TypeScript Compilation

`pnpm tsc --noEmit` passed with zero errors (verified live during this verification).

### Commit Verification

All commits documented in summaries confirmed present in git history:
- `19f7640` — feat(04-01): add people and assignment server actions
- `3afa26c` — feat(04-02): create PeopleSection controlled component
- `d61a13e` — feat(04-03): extend ItemList with people prop and assignment chips
- `15d0b57` — feat(04-03): wire people state coordination, PeopleSection, and unassigned banner
- `5d12254` — fix(04-03): compute newIds before setItems to fix chip persistence
- `36dfa9a` — docs(04-04): complete people-and-assignments human verification checkpoint

---

## Gaps Summary

No gaps. All 17 observable truths verified across 4 key files. All 6 requirement IDs satisfied. All key links wired end-to-end. TypeScript compiler clean. Human verification checkpoint passed and documented.

---

_Verified: 2026-03-01T22:00:00Z_
_Verifier: Claude (gsd-verifier)_
