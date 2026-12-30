# Brand images

Vector files with transparent backgrounds, sharp at any size, and one PNG made from them. Where each may appear, and at what size, is set in
[DESIGN.md, Illustrations](../../DESIGN.md#illustrations): one drawing per screen, never recolored, cropped or redrawn.

| File | What it is | Natural size | Where |
|---|---|---|---|
| `wordmark.svg` | "Splitner" with its pink stroke and rays | 1098 × 340 | home page, view link's header |
| `mug.svg` | the mug alone | 497 × 562 | home page, empty states, view link's header |
| `bottle.svg` | the bottle alone, with its glass and splashes | 537 × 652 | home page, empty states, view link's header |
| `mug-and-bottle.svg` | both, with the blob, stars, splashes and ground shadow; counts as one drawing | 1053 × 678 | home page, empty states, view link's header |
| `link-preview.png` | the wordmark over `mug-and-bottle.svg`, on cream; not transparent | 1200 × 630 | preview card of shared links |

- **Light backgrounds only.** The lettering, outlines, arms and legs are ink, so they disappear on ink.
- **Alternative text:** "Splitner" for the wordmark, empty (`alt=""`) for the mascots.
- **The mug's hand is in both single files.** In the source it rests on the bottle and hides a strip of it. The bottle
  keeps the hand, closed by a piece of the mug's outline, because what is behind it was never drawn.
- **The single files have no ground shadow.** The two share one in the source, and the shoes' outlines merge into it;
  there the outline was completed at its usual width.
- **Colors** are DESIGN.md's tokens where the source has the same color. The bottle's browns, the beer's shading and
  highlights, the tongues, the soles and the darker pink shading have no token.

## Credit

Traced from an image supplied by Felipe Garrido:
<https://github.com/user-attachments/assets/d2a4e28a-0a18-4a52-ae23-e0a9e0c010de> (PNG, 1536 × 1024).
