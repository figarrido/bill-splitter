# Summary view: which layout?

**Chosen on 2026-12-28 by Felipe: A1, "La boleta" with the share in a bar at the bottom.**

The bill is shown as a receipt. Picking a name marks the items that participant had and shows their part of
each. A bar fixed at the bottom keeps their share and the button that copies the payer's transfer details
in sight while the page scrolls.

- **Why the bar:** in the first version the share was only at the end of the receipt. On a phone nothing
  showed that it had changed when a participant was picked.
- **The amount enters again on each change of participant**, except with reduced motion.
- **The bar has four states**, one per screenshot: nobody picked (`everyone.png`), owes (`owes.png`), settled
  (`settled.png`) and the payer, who sees what is still owed (`payer.png`). `desktop-owes.png` is the desktop size.

Not chosen: A2 (share at the top of the receipt), B "Tu parte" (asks who you are, then only your share) and
C "La mesa" (the group and who has settled). All are in `src/app/prototype/summary/`.

Not decided here: a bill with unassigned items, a bill with no participants, long bills or many
participants, and what the organizer sees.

This branch is never merged. The page is built again from its ticket, with tests; the sample data is invented.
