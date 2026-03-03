# Phase 6: Home Page - Context

**Gathered:** 2026-03-02
**Status:** Ready for planning

<domain>
## Phase Boundary

A navigable home page that lists recent bills and provides a "Create Bill" CTA — completing the product loop. The home page replaces the current create-only form with a page that both lists bills and lets users create new ones.

</domain>

<decisions>
## Implementation Decisions

### Bill list presentation
- Simple list layout (not cards or table) — consistent with the app's minimal zinc palette
- Each row shows: bill name and creation date
- Bills ordered by most recently created first
- No item count, person count, or totals — name and date are sufficient at a glance

### Create CTA design
- Keep the existing "type a name → create" form pattern (already implemented and working)
- CTA lives alongside the bill list — form or button at the top of the page
- After creation, navigate to `/bills/:share_token/edit` (same as current behavior)

### Empty state
- Simple inline message: no illustration needed
- Something like "No bills yet — create your first one above"
- No suggested actions beyond the existing create form

### Recency scope
- Show all bills, ordered by `created_at` descending
- No pagination or "load more" for MVP — bill counts will be small

### Server vs client
- Home page should be a Server Component (fetch bills server-side)
- Extract a small Client Component only for the create form (requires `useState` / `useRouter`)

### Claude's Discretion
- Exact date formatting style (e.g., "Feb 28" vs "2026-02-28" vs "3 days ago")
- Precise spacing and typography for the bill list rows
- Whether to extract the create form into a separate component or keep it inline

</decisions>

<specifics>
## Specific Ideas

No specific requirements — open to standard approaches.

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/actions/bill.ts`: has `createBill` and `deleteBill` — needs a new `listBills` action added
- `src/app/page.tsx`: existing home page with create-bill form — will be refactored (not replaced wholesale)
- `ActionResult<T>` pattern: established for all server actions

### Established Patterns
- Tailwind zinc palette: `bg-zinc-50` page background, `bg-white` card/panel surfaces, `text-zinc-900` headings
- Server Components by default: fetch data at page level, pass to client children
- `'use client'` only for interactivity — create form needs it, bill list does not

### Integration Points
- `src/app/page.tsx` → becomes the home page (route `/`)
- `src/actions/bill.ts` → add `listBills()` returning `ActionResult<Bill[]>`
- Navigation: bill list items link to `/bills/:share_token/edit` (edit page)

</code_context>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 06-home-page*
*Context gathered: 2026-03-02*
