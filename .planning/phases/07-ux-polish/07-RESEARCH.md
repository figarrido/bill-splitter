# Phase 7: UX Polish - Research

**Researched:** 2026-03-02
**Domain:** Next.js App Router navigation + React keyboard event handling
**Confidence:** HIGH

## Summary

Phase 7 closes two specific UX gaps surfaced in the v1.0 Milestone Audit: (1) no "Home" navigation link exists on either the edit page or the summary page, forcing users to rely on browser back or manual URL editing; (2) pressing Enter in the new-item name field does nothing, inconsistent with the already-implemented Enter handler on the price field.

Both changes are narrow, surgical, and low-risk. Plan 07-01 adds a Next.js `<Link href="/">` element to two pages. Plan 07-02 adds a single `onKeyDown` handler to one `<input>` element in `ItemList.tsx`. No new dependencies, no schema changes, no new components. The existing codebase already contains all patterns needed.

**Primary recommendation:** Copy existing patterns exactly — the "View Summary" link on the edit page and the `onKeyDown` Enter handler on the price input are the templates for both changes.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js `Link` | already in project | Client-side navigation with prefetching | Already used throughout codebase; zero configuration needed |
| React `onKeyDown` | already in project | Keyboard event interception on inputs | Already implemented on price input in ItemList.tsx line 402 |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Tailwind CSS | already in project | Styling the Home link to match existing link styles | Consistent with `text-sm text-zinc-500 hover:text-zinc-700` pattern |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Inline `<Link href="/">` | A shared nav component | Nav component is overkill for two simple links; inline is faster and consistent with existing `View Summary` / `Edit bill` link pattern |
| `useRouter().push('/')` | `<Link href="/">` | `<Link>` is always preferred for user-visible navigation; `useRouter` is for programmatic redirects (post-delete already uses it correctly) |

**Installation:** None required — no new packages.

## Architecture Patterns

### Recommended Project Structure
No structural changes needed. Both changes are modifications to existing files:

```
src/
├── app/bills/[share_token]/edit/page.tsx   — add Home link (07-01)
├── app/bills/[share_token]/page.tsx        — add Home link (07-01)
└── components/ItemList.tsx                  — add Enter handler to name input (07-02)
```

### Pattern 1: Navigation Link Using Next.js Link

**What:** A `<Link>` pointing to `/` renders as an anchor tag with client-side navigation and prefetching.
**When to use:** Any user-triggered navigation to a static, known route.
**Example from existing codebase:**
```tsx
// Source: src/app/bills/[share_token]/edit/page.tsx lines 224-229
<Link
  className="text-sm text-zinc-500 hover:text-zinc-700"
  href={`/bills/${share_token}`}
>
  View Summary
</Link>

// Source: src/app/bills/[share_token]/page.tsx lines 57-62
<Link
  className="text-sm text-zinc-500 hover:text-zinc-700"
  href={`/bills/${share_token}/edit`}
>
  Edit bill
</Link>
```
The Home link should match this style exactly: `className="text-sm text-zinc-500 hover:text-zinc-700"`.

### Pattern 2: Enter Key Handler on Input

**What:** `onKeyDown` checks `e.key === 'Enter'`, calls `e.preventDefault()` to block form submission, then invokes the submit handler.
**When to use:** Any input where Enter should trigger a custom action rather than default browser behavior.
**Example from existing codebase:**
```tsx
// Source: src/components/ItemList.tsx lines 402-407 (price input)
onKeyDown={(e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    void handleSubmitNewItem();
  }
}}
```
The name input Enter handler should be byte-for-byte identical to this pattern.

### Anti-Patterns to Avoid

- **Using `onClick` instead of `onKeyDown` for keyboard events:** `onClick` does not fire on Enter in text inputs by default.
- **Calling `handleSubmitNewItem()` without `e.preventDefault()`:** Would allow browser default behavior (potential form submit) even though there is no wrapping `<form>` element in this table-based layout. Include it anyway for safety and consistency.
- **Using `router.push('/')` for the Home link:** `useRouter` is imported in `edit/page.tsx` and is used only for programmatic post-delete redirect. The edit page is already a Client Component so this would technically work, but `<Link>` is semantically correct for navigation links. The summary page is a Server Component — `useRouter` is not available there at all.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Client-side nav to `/` | Custom `<a>` tag or `router.push` | Next.js `<Link href="/">` | `<Link>` provides prefetching, correct anchor semantics, and accessibility for free |
| Enter key detection | Custom `keyCode` or `which` checks | `e.key === 'Enter'` | `e.key` is the modern standard; `keyCode` is deprecated |

**Key insight:** Both changes require zero new infrastructure — the patterns already exist in the codebase and just need to be applied to two additional spots.

## Common Pitfalls

### Pitfall 1: Summary Page is a Server Component

**What goes wrong:** Attempting to use hooks (`useRouter`, `useState`) or event handlers directly in `src/app/bills/[share_token]/page.tsx`.
**Why it happens:** The summary page has no `'use client'` directive — it is an async Server Component. React hooks are not available.
**How to avoid:** Use only `<Link href="/">` (which works in Server Components — it is a regular component, not a hook). No client-side code needed for a navigation link.
**Warning signs:** TypeScript/ESLint error "React Hooks can only be called inside a function component"; Next.js build error about server/client mismatch.

### Pitfall 2: Placing the Home Link in the Wrong Location in the Edit Page

**What goes wrong:** Adding the Home link inside the `if (loading)` block or `if (!bill)` block, making it invisible during the initial load.
**Why it happens:** The edit page renders loading/null states early before the main JSX.
**How to avoid:** Add the Home link to the main JSX return (after `if (loading)` and `if (!bill)` guards), near the existing "View Summary" link block (lines 222-234 of `edit/page.tsx`).
**Warning signs:** Home link disappears when page first loads, reappears after bill data arrives.

### Pitfall 3: Forgetting `newNameRef` Focus After Name-Field Enter Submit

**What goes wrong:** After pressing Enter in the name field, focus jumps to somewhere unexpected instead of back to a fresh name input.
**Why it happens:** `handleSubmitNewItem()` already calls `newNameRef.current?.focus()` at line 138 — this is the correct behavior. No additional focus management is needed.
**How to avoid:** Do not add duplicate focus calls. The existing `handleSubmitNewItem()` already handles: clear name, clear price, refocus name. The Enter handler in the name field only needs to call `void handleSubmitNewItem()` — same as the price field does.
**Warning signs:** If focus behaves differently after name-Enter vs price-Enter, check for duplicate focus calls.

### Pitfall 4: Enter on Name Field When Name is Empty

**What goes wrong:** Calling `handleSubmitNewItem()` with an empty name does nothing (early return at line 106: `if (!trimmedName || isNaN(price) || price < 0) return;`). This is correct — no action, no error.
**Why it happens:** The submit guard already handles this gracefully.
**How to avoid:** No special handling needed. The guard in `handleSubmitNewItem` is sufficient.

## Code Examples

Verified patterns from the project source:

### Home Link for Edit Page (07-01)

The edit page already has a "View Summary" link + unassigned warning + CopyButton row. Add a Home link adjacent to or before the "View Summary" link:

```tsx
// In src/app/bills/[share_token]/edit/page.tsx
// Near lines 222-234 (the div containing View Summary link)
<div className="mt-2 flex items-center gap-2">
  <Link
    className="text-sm text-zinc-500 hover:text-zinc-700"
    href="/"
  >
    Home
  </Link>
  <Link
    className="text-sm text-zinc-500 hover:text-zinc-700"
    href={`/bills/${share_token}`}
  >
    View Summary
  </Link>
  {hasUnassignedItems ? (
    <span className="text-xs text-orange-600">Some items unassigned</span>
  ) : null}
  <CopyButton shareToken={share_token} />
</div>
```

### Home Link for Summary Page (07-01)

The summary page header has a flex row with "Edit bill" link and CopyButton. Add Home link in the same row:

```tsx
// In src/app/bills/[share_token]/page.tsx
// Near lines 56-64 (the div.flex containing Edit bill link)
<div className="flex shrink-0 items-center gap-2">
  <Link
    className="text-sm text-zinc-500 hover:text-zinc-700"
    href="/"
  >
    Home
  </Link>
  <Link
    className="text-sm text-zinc-500 hover:text-zinc-700"
    href={`/bills/${share_token}/edit`}
  >
    Edit bill
  </Link>
  <CopyButton shareToken={share_token} />
</div>
```

### Enter Handler for Name Input (07-02)

Add `onKeyDown` to the name input in the add-item row (currently lines 379-388 in ItemList.tsx):

```tsx
// In src/components/ItemList.tsx
// New-item name input — add onKeyDown identical to price input
<input
  ref={newNameRef}
  className="w-full rounded border border-zinc-300 px-2 py-1 text-sm text-zinc-900 placeholder-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
  placeholder="Item name"
  type="text"
  value={newName}
  onChange={(e) => {
    setNewName(e.target.value);
  }}
  onKeyDown={(e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      void handleSubmitNewItem();
    }
  }}
/>
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `e.keyCode === 13` | `e.key === 'Enter'` | Modern browsers (~2017+) | `e.key` is readable, not deprecated |
| `<a href="/">` with full reload | `<Link href="/">` | Next.js App Router | Prefetching, SPA navigation, no flash |

**Deprecated/outdated:**
- `e.keyCode` / `e.which`: Deprecated in browsers; use `e.key` string comparison (already done correctly in the price input handler at line 403).

## Open Questions

1. **Where exactly to position the Home link on each page**
   - What we know: Placement should follow existing link style patterns; no existing Home link to reference
   - What's unclear: Should it be the leftmost link in each navigation row, or placed elsewhere (e.g., above the bill name)?
   - Recommendation: Place it leftmost in the existing flex row that contains other nav links — consistent with reading-order hierarchy (Home > Edit/Summary > Copy). No new UI region needed.

2. **Link label: "Home" vs "Back" vs an icon**
   - What we know: Existing links use descriptive labels ("View Summary", "Edit bill") in plain text; no icon-only buttons for navigation
   - What's unclear: Whether "Home" is clearer than "Back" for users who arrived by sharing a link (not by navigating forward)
   - Recommendation: Use "Home" — it is directionally correct regardless of how the user arrived; "Back" implies browser history.

## Sources

### Primary (HIGH confidence)
- Direct code reading: `src/app/bills/[share_token]/edit/page.tsx` — confirmed Link import, existing nav link pattern, component structure
- Direct code reading: `src/app/bills/[share_token]/page.tsx` — confirmed Server Component (no `'use client'`), existing Link import and nav pattern
- Direct code reading: `src/components/ItemList.tsx` — confirmed existing `onKeyDown` Enter handler on price input at line 402, confirmed name input has no `onKeyDown` at lines 379-388
- Direct code reading: `.planning/v1.0-MILESTONE-AUDIT.md` — confirmed exact tech debt items being addressed (global items 3 and 4)

### Secondary (MEDIUM confidence)
- Next.js App Router documentation (training knowledge, verified against project usage patterns): `<Link>` is a regular React component usable in both Server and Client Components; `useRouter` is client-only.

### Tertiary (LOW confidence)
- None — both changes are fully grounded in project source code evidence.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — both changes use existing imported libraries (`next/link`, React event system); zero new dependencies
- Architecture: HIGH — both patterns are literally copied from existing code in the same files being modified
- Pitfalls: HIGH — all pitfalls are observable from direct code inspection (server vs client component boundary, loading guard location, existing focus behavior)

**Research date:** 2026-03-02
**Valid until:** Stable — no external API dependency; valid as long as the codebase files listed above are not restructured
