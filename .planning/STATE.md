# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-24)

**Core value:** Bill entry feels effortless — fast enough that 10 items takes no longer than reading the physical receipt
**Current focus:** Phase 1 — Calculation Foundation

## Current Position

Phase: 1 of 6 (Calculation Foundation)
Plan: 0 of TBD in current phase
Status: Ready to plan
Last activity: 2026-02-24 — ROADMAP.md created (6 phases, 27 v1 requirements mapped)

Progress: [░░░░░░░░░░] 0%

## Performance Metrics

**Velocity:**
- Total plans completed: 0
- Average duration: -
- Total execution time: -

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| - | - | - | - |

**Recent Trend:**
- Last 5 plans: -
- Trend: -

*Updated after each plan completion*

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- Prices stored as integers (cents) — eliminates floating-point rounding; CLP has no fractional unit so price_cents = peso amount
- Tip is proportional — heavier eaters pay more tip; `(person_subtotal / bill_subtotal) × tip_amount`
- Integer remainder in equal splits goes to first person alphabetically (deterministic)
- Item deduplication by name+price — speeds up entry for repeated items
- No auth — share_token UUID in URL is sufficient for MVP

### Pending Todos

None yet.

### Blockers/Concerns

None yet.

## Session Continuity

Last session: 2026-02-24
Stopped at: ROADMAP.md written. 6 phases, 27/27 v1 requirements mapped. Ready to plan Phase 1.
Resume file: None
