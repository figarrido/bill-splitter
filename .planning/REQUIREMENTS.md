# Requirements: Bill Splitter

**Defined:** 2026-02-24
**Core Value:** Bill entry feels effortless — fast enough that 10 items takes no longer than reading the physical receipt

## v1 Requirements

### Bills

- [ ] **BILL-01**: User can create a bill with a name
- [ ] **BILL-02**: User can view a list of recent bills on the home page
- [ ] **BILL-03**: Bill is stored in Supabase and accessible via URL using its `share_token`
- [ ] **BILL-04**: User can delete a bill

### Items

- [ ] **ITEM-01**: User can add an item with a name and price to a bill
- [ ] **ITEM-02**: Each item has a quantity field (default 1); user can set N units
- [ ] **ITEM-03**: Adding an item with the same name and price as an existing row increments that row's quantity instead of creating a duplicate
- [ ] **ITEM-04**: Running subtotal (sum of all item price × quantity) is always visible while editing
- [ ] **ITEM-05**: User can edit an existing item's name, price, or quantity
- [ ] **ITEM-06**: User can delete an item from a bill
- [ ] **ITEM-07**: Tab key moves focus from the item name field to the price field
- [ ] **ITEM-08**: Enter key submits the current item row and opens a fresh empty row

### People

- [ ] **PEPL-01**: User can add a participant to a bill by name
- [ ] **PEPL-02**: Participant names are unique within a bill (enforced client-side and by DB constraint)
- [ ] **PEPL-03**: User can remove a participant from a bill

### Assignments

- [ ] **ASGN-01**: User can assign each item to one or more participants via a checkbox matrix (items as rows, people as columns)
- [ ] **ASGN-02**: Items with no assignees are flagged with a visible warning
- [ ] **ASGN-03**: Item cost is split evenly among all assignees of that item (equal split); integer remainder goes to the first person alphabetically

### Tip

- [ ] **TIP-01**: User can set a tip percentage on a bill; default is 10%
- [ ] **TIP-02**: Tip amount (in currency) is displayed alongside the subtotal so the user can compare with the physical bill
- [ ] **TIP-03**: Tip is distributed proportionally — each person's tip share equals `(person subtotal / bill subtotal) × tip amount`

### Summary

- [ ] **SUMM-01**: Bill summary shows each participant's subtotal, tip share, and total owed
- [ ] **SUMM-02**: User can copy a shareable read-only link to the bill summary
- [ ] **SUMM-03**: Summary link is accessible without authentication (anyone with the URL can view)
- [ ] **SUMM-04**: Bills with unassigned items display a warning; sharing is discouraged until resolved

### Currency

- [ ] **CURR-01**: Price input accepts whole numbers only (no decimal input); designed for CLP by default
- [ ] **CURR-02**: Currency display logic is abstracted behind a utility so locale/format can be changed without touching every component

## v2 Requirements

### Payer Tracking

- **PAYR-01**: One or more participants can be marked as the bill payer
- **PAYR-02**: Summary shows amounts owed *to* each payer, not just totals
- **PAYR-03**: Settlement summary: who owes what to whom when multiple people paid partial amounts

### Custom Splits

- **SPLT-01**: Items can be split by custom percentages instead of equally
- **SPLT-02**: Split configuration UI in the assignment matrix

### Collaboration

- **COLL-01**: Anyone with the share link can add/edit items (not read-only)
- **COLL-02**: Real-time sync when multiple people edit the same bill

## Out of Scope

| Feature | Reason |
|---------|--------|
| User authentication / accounts | share_token access control is sufficient for MVP; accounts add friction |
| Multiple currencies on one bill | Single currency per bill; locale switching is sufficient |
| Tax line (separate from tip) | Tip covers the Chilean boleta use case; tax deferred |
| Mobile native app | Web-first; responsive layout sufficient for v1 |
| Bill history / audit log | Not needed for the core splitting use case |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| BILL-01 | Phase 2 | Pending |
| BILL-02 | Phase 6 | Pending |
| BILL-03 | Phase 2 | Pending |
| BILL-04 | Phase 2 | Pending |
| ITEM-01 | Phase 3 | Pending |
| ITEM-02 | Phase 3 | Pending |
| ITEM-03 | Phase 3 | Pending |
| ITEM-04 | Phase 3 | Pending |
| ITEM-05 | Phase 3 | Pending |
| ITEM-06 | Phase 3 | Pending |
| ITEM-07 | Phase 3 | Pending |
| ITEM-08 | Phase 3 | Pending |
| PEPL-01 | Phase 4 | Pending |
| PEPL-02 | Phase 4 | Pending |
| PEPL-03 | Phase 4 | Pending |
| ASGN-01 | Phase 4 | Pending |
| ASGN-02 | Phase 4 | Pending |
| ASGN-03 | Phase 1 | Pending |
| TIP-01 | Phase 2 | Pending |
| TIP-02 | Phase 3 | Pending |
| TIP-03 | Phase 1 | Pending |
| SUMM-01 | Phase 5 | Pending |
| SUMM-02 | Phase 5 | Pending |
| SUMM-03 | Phase 5 | Pending |
| SUMM-04 | Phase 4 | Pending |
| CURR-01 | Phase 2 | Pending |
| CURR-02 | Phase 1 | Pending |

**Coverage:**
- v1 requirements: 27 total
- Mapped to phases: 27
- Unmapped: 0 ✓

---
*Requirements defined: 2026-02-24*
*Last updated: 2026-02-24 — traceability updated to match ROADMAP.md phase numbering*
