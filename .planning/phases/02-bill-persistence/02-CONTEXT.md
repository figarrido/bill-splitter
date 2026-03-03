# Phase 2: Bill Persistence - Context

**Gathered:** 2026-02-24
**Status:** Ready for planning

<domain>
## Phase Boundary

Create, view, and delete bills stored in Supabase, accessible by URL via share_token. Covers the bill creation entry point, the bill edit page shell, tip persistence, and the URL routing structure that subsequent phases will build on. Item entry, people, assignments, and the read-only summary view are separate phases.

</domain>

<decisions>
## Implementation Decisions

### Bill creation entry point
- Root route `/` hosts a minimal create-bill page: a bill name input and a Create button — nothing more
- After creation, the user is redirected to `/bills/[share_token]/edit`
- This root page will be replaced/upgraded by Phase 6 (home page with recent bills list)

### URL routing structure
- Edit page: `/bills/[share_token]/edit` — where the owner builds the bill
- Read-only/shareable view: `/bills/[share_token]` — Phase 5 will build the read-only summary here
- share_token is the URL-facing identifier; bill_id stays internal

### Bill page shell structure
- Single-column, centered layout with a max-width container
- Sections in Phase 2: bill name (header area) + tip percentage field
- Phases 3 and 4 will append their own sections (items, people/assignments) below
- No placeholder sections for future content — shell stays minimal

### Bill name editing
- Inline edit: clicking the bill name in the header allows editing it in place
- Persisted back to Supabase on confirmation (blur or Enter)

### Tip field
- Defaults to 10%
- Visible on the bill edit page from the start
- Persisted to Supabase when changed

### Delete action
- Accessible via a kebab/settings menu (not a primary visible button)
- Keeps delete out of the way to avoid accidental triggers

### Claude's Discretion
- Exact kebab menu placement and design
- Confirmation step behavior for delete (dialog vs. inline confirm)
- Tip field save trigger (blur, Enter, debounce)
- Loading/error states for Supabase operations
- Max-width value for centered container

</decisions>

<specifics>
## Specific Ideas

No specific references — open to standard approaches for all implementation details.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 02-bill-persistence*
*Context gathered: 2026-02-24*
