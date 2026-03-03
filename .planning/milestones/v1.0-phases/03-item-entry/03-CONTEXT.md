# Phase 3: Item Entry - Context

**Gathered:** 2026-02-28
**Status:** Ready for planning

<domain>
## Phase Boundary

Users can build a bill's item list at speed — add items (name + price), edit them inline, manage quantities, and see a live running subtotal with tip. Assigning items to people and viewing per-person totals are separate phases.

</domain>

<decisions>
## Implementation Decisions

### Deduplication behavior
- When a duplicate is detected (same name + price), scroll to and briefly flash/highlight the matched row (~1 second), then increment its quantity by 1
- Name matching is case-insensitive with whitespace trimmed; price must also match exactly
- Duplicate detection is silent — no toast or modal, just the row highlight

### Inline editing & quantity controls
- All item fields (name, price, quantity) are always-editable inputs — no click-to-edit toggle
- Quantity control: +/− buttons flanking a directly editable number field (both interactions supported)
- Delete: trash icon always visible on every row
- Pressing − at quantity 1 removes the row automatically (no confirmation)

### Running subtotal display
- Sticky footer pinned to the bottom of the screen
- Shows three values: Subtotal | Tip (X%) | Total
- Values update instantly with no animation
- Footer is hidden when the item list is empty; appears once the first item is added

### Claude's Discretion
- Keyboard flow and Tab/Enter navigation design
- Exact visual styling of the highlighted duplicate row
- Layout and spacing of the sticky footer
- Row highlight color/animation implementation details

</decisions>

<specifics>
## Specific Ideas

No specific references or examples — open to standard approaches within the decisions above.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 03-item-entry*
*Context gathered: 2026-02-28*
