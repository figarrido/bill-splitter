# Brand images

Vector files with transparent backgrounds, sharp at any size, and one PNG made from them. Where each may appear, and at what size, is set in
[DESIGN.md, Illustrations](../../DESIGN.md#illustrations): one drawing per screen, never recolored or cropped, and redrawn only with Felipe's approval.

| File | What it is | Natural size | Where |
|---|---|---|---|
| `wordmark.svg` | "Splitner" with its pink stroke and rays | 1098 × 340 | home page, view link's header |
| `mug.svg` | the mug alone | 497 × 562 | home page, empty states, view link's header |
| `bottle.svg` | the bottle alone, with its glass and splashes | 537 × 652 | home page, empty states, view link's header |
| `mascots.svg` | both, with the blob, stars, splashes and ground shadow; counts as one drawing | 2106 × 1356 | home page, empty states, view link's header |
| `link-preview.png` | the wordmark over the pair, as it was before it was redrawn, on cream; not transparent | 1200 × 630 | preview card of shared links |

- **Light backgrounds only.** The lettering, outlines, arms and legs are ink, so they disappear on ink.
- **Alternative text:** "Splitner" for the wordmark, empty (`alt=""`) for the mascots.
- **The mug's hand is in both single files.** In the source it rests on the bottle and hides a strip of it. The bottle
  keeps the hand, closed by a piece of the mug's outline, because what is behind it was never drawn.
- **`mascots.svg` is the whole drawing and also each part alone.** Below what it shows, where nobody looks, every part is
  repeated by itself with a `<view>` around it: `mascots.svg#foam-only`, in an `<img>`, is the foam where it belongs in the whole.
  So the browser downloads one file and moves each part on its own (`src/components/MascotPart.tsx`).
  The open and closed hands of the entrance, and the lines of the bump, are only there.
- **What was redrawn in it**, approved by Felipe on 2026-12-31. New: an arm for each between them, their open hands and fists.
  Completed, because something hid it: the blob, the shadow, the mug's handle and the glass under its foam, and the bottle's
  edge behind the mug's hand and its own arm. The rest is the source's outline, to half a unit of its 1053.
- **The single files have no ground shadow.** The two share one in the source, and the shoes' outlines merge into it;
  there the outline was completed at its usual width.
- **Colors** are DESIGN.md's tokens where the source has the same color. The bottle's browns, the beer's shading and
  highlights, the tongues, the soles and the darker pink shading have no token.

## Credit

Traced from an image supplied by Felipe Garrido:
<https://github.com/user-attachments/assets/d2a4e28a-0a18-4a52-ae23-e0a9e0c010de> (PNG, 1536 × 1024).
