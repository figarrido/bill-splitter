# Roadmap: Bill Splitter

## Milestones

- ✅ **v1.0 MVP** — Phases 1-8 (shipped 2026-03-03)
- 🚧 **v1.1 Item Breakdown in Summary** — Phase 9 (in progress)

## Phases

<details>
<summary>✅ v1.0 MVP (Phases 1–8) — SHIPPED 2026-03-03</summary>

- [x] **Phase 1: Calculation Foundation** — Pure logic layer: split math, tip math, currency utilities (completed 2026-02-24)
- [x] **Phase 2: Bill Persistence** — Create/read/delete bills stored in Supabase with share_token URLs (completed 2026-02-28)
- [x] **Phase 3: Item Entry** — Full item entry UX with keyboard flow, deduplication, running subtotal (completed 2026-02-28)
- [x] **Phase 4: People and Assignments** — Add participants, item-centric chip assignment UI, unassigned warnings (completed 2026-03-01)
- [x] **Phase 5: Bill Summary** — Per-person totals with tip, shareable read-only view (completed 2026-03-02)
- [x] **Phase 6: Home Page** — Recent bills list, create CTA, complete product loop (completed 2026-03-02)
- [x] **Phase 7: UX Polish** — Home nav links on edit/summary pages; Enter key on item name field (completed 2026-03-02)
- [x] **Phase 8: Code Quality** — Remove dead code, orphaned types, fix docs inconsistencies (completed 2026-03-03)

Full details: `.planning/milestones/v1.0-ROADMAP.md`

</details>

---

### 🚧 v1.1 Item Breakdown in Summary (In Progress)

**Milestone Goal:** Surface per-item detail inside the read-only summary so each participant can see exactly what they're paying for.

## Phases (v1.1)

- [ ] **Phase 9: Item Breakdown in Summary** - Collapsible person cards with per-item price breakdown and shared-item attribution

## Phase Details

### Phase 9: Item Breakdown in Summary
**Goal**: Each participant can expand their summary card to reveal exactly what they ordered and their individual share per item, including who else shared each item
**Depends on**: Phase 8 (v1.0 complete)
**Requirements**: SUMM-05, SUMM-06, SUMM-07
**Success Criteria** (what must be TRUE):
  1. User can click a person card on the summary page to expand it and see that person's assigned items
  2. Clicking an expanded card again collapses it back to the totals-only view; cards are collapsed by default on page load
  3. Each item row in the expanded view shows the item name, full item total (price × quantity), and that person's individual share (e.g. "Beer $5,000 ÷ 2 = $2,500")
  4. Items shared with other participants display the names of the other assignees (e.g. "shared with Ana, Luis")
**Plans**: TBD

Plans:
- [ ] 09-01: TBD

## Progress

| Phase | Milestone | Plans Complete | Status | Completed |
|-------|-----------|----------------|--------|-----------|
| 1. Calculation Foundation | v1.0 | 1/1 | Complete | 2026-02-24 |
| 2. Bill Persistence | v1.0 | 5/5 | Complete | 2026-02-28 |
| 3. Item Entry | v1.0 | 4/4 | Complete | 2026-02-28 |
| 4. People and Assignments | v1.0 | 4/4 | Complete | 2026-03-01 |
| 5. Bill Summary | v1.0 | 3/3 | Complete | 2026-03-02 |
| 6. Home Page | v1.0 | 3/3 | Complete | 2026-03-02 |
| 7. UX Polish | v1.0 | 2/2 | Complete | 2026-03-02 |
| 8. Code Quality | v1.0 | 2/2 | Complete | 2026-03-03 |
| 9. Item Breakdown in Summary | v1.1 | 0/TBD | Not started | - |
