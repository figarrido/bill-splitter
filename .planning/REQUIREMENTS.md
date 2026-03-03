# Requirements: Bill Splitter

**Defined:** 2026-03-03
**Core Value:** Bill entry feels effortless — fast enough that 10 items takes no longer than reading the physical receipt

## v1.1 Requirements

### Summary

- [ ] **SUMM-05**: User can expand a person's summary card to reveal a list of their assigned items
- [ ] **SUMM-06**: Each item in the expanded view shows the item name, full item total (price × quantity), and that person's individual share (e.g. "Beer $5,000 ÷ 2 = $2,500")
- [ ] **SUMM-07**: Items assigned to multiple people display the names of the other assignees (e.g. "shared with Ana, Luis")

## Future Requirements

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
| User authentication / accounts | share_token access control is sufficient; accounts add friction |
| Multiple currencies on one bill | Single currency per bill; locale switching is a one-line change |
| Tax line (separate from tip) | Tip covers the Chilean boleta use case; tax deferred |
| Mobile native app | Web-first; responsive layout sufficient |
| Bill history / audit log | Not needed for the core splitting use case |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| SUMM-05 | Phase 9 | Pending |
| SUMM-06 | Phase 9 | Pending |
| SUMM-07 | Phase 9 | Pending |

**Coverage:**
- v1.1 requirements: 3 total
- Mapped to phases: 3
- Unmapped: 0

---
*Requirements defined: 2026-03-03*
*Last updated: 2026-03-03 after roadmap creation (Phase 9 mapped)*
