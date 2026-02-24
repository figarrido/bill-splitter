# Project State

## Project Reference

**Building:** Bill splitter web app — keyboard-driven item entry, proportional tip, assignment matrix, per-person totals
**Core Value:** Bill entry feels effortless — fast enough that 10 items takes no longer than reading the physical receipt

## Current Position

**Stage:** Initialization — mid-flow (research step interrupted)
**Phase:** Pre-roadmap — no ROADMAP.md yet
**Status:** Blocked — research agents hit rate limit, no research files written

## Progress

```
[Initialization] ████████████░░░░░░░  60%
  ✅ PROJECT.md
  ✅ config.json
  ✅ codebase map (.planning/codebase/)
  ❌ Research (.planning/research/ — empty, rate limit hit)
  ❌ REQUIREMENTS.md
  ❌ ROADMAP.md
```

## Recent Decisions

- **CLP-first currency** — whole-number prices, extensible to other currencies later
- **Tip: proportional** — each person pays tip proportional to their subtotal
- **Item deduplication** — same name + price → increment quantity instead of new row
- **No auth** — share_token UUID in URL is sufficient for MVP
- **Payer tracking deferred** — v2 feature; v1 just shows totals owed

## Blockers

- Research agents hit rate limit (4am Santiago reset) — research files were not written
- Options: re-run research now, or skip research and go straight to REQUIREMENTS.md + ROADMAP.md

## Pending Todos

_(none)_

## Session Continuity

Last session: 2026-02-24
Stopped at: Research step — 4 parallel agents spawned (STACK.md, FEATURES.md, ARCHITECTURE.md, PITFALLS.md) but all hit rate limit before writing
Resume file: none
Next: Either re-run research or skip to requirements+roadmap
