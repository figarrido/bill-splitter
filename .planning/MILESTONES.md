# Milestones

## v1.0 MVP (Shipped: 2026-03-03)

**Phases completed:** 8 phases, 24 plans
**Timeline:** 2026-02-24 → 2026-03-03 (8 days)
**Codebase:** ~2,370 lines TypeScript | 114 git commits | 129 files changed

**Key accomplishments:**
- Pure calculation engine — `calculatePersonSubtotals`, `calculateTipShares`, `formatCurrency` — integer-only math, 18 unit tests, zero floating-point errors
- Full bill CRUD wired to Supabase — create/read/update/delete via `share_token` URLs, cascading deletes, not-found boundaries
- Keyboard-driven item entry UX — Tab/Enter flow, deduplication (same name+price increments quantity), live sticky subtotal/tip/total footer
- Participant chips and assignment UI — per-item chip toggles, orange unassigned indicators, bill-level warning banner
- Read-only bill summary with shareable link — per-person subtotal/tip share/total, CopyButton, public access without auth
- Complete product loop — home page listing recent bills with create→edit→share→home navigation cycle
- Navigation dead-ends eliminated (Phase 7) — Home links on edit/summary pages, Enter key on name input
- Clean codebase at ship (Phase 8) — removed dead type/fallback, normalized import, cleared stale comment

**Requirements:** 27/27 v1 requirements satisfied (3-source cross-reference: VERIFICATION + SUMMARY + traceability)
**Audit:** `.planning/milestones/v1.0-MILESTONE-AUDIT.md` | Archive: `milestones/v1.0-ROADMAP.md`, `milestones/v1.0-REQUIREMENTS.md`

---

