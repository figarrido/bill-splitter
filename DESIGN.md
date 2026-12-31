---
version: alpha
name: Splitner
description: >-
  Design system for Splitner, which splits a bar or restaurant bill item by item. Phone first, light only.
  Cream paper, green-black ink, pink fills with an ink outline, beer amber for warnings.
colors:
  # Named after the shadcn variable each one fills in src/app/globals.css
  background: "oklch(0.958 0.025 62)" # #feeee1
  foreground: "oklch(0.235 0.032 181)" # #0a231f
  card: "oklch(0.987 0.009 70)" # #fffaf4
  card-foreground: "oklch(0.235 0.032 181)" # #0a231f
  popover: "oklch(0.987 0.009 70)" # #fffaf4
  popover-foreground: "oklch(0.235 0.032 181)" # #0a231f
  primary: "oklch(0.731 0.150 16)" # #f77d88
  primary-foreground: "oklch(0.235 0.032 181)" # #0a231f
  secondary: "oklch(0.987 0.009 70)" # #fffaf4
  secondary-foreground: "oklch(0.235 0.032 181)" # #0a231f
  muted: "oklch(0.915 0.028 62)" # #f1dfd1
  muted-foreground: "oklch(0.49 0.025 178)" # #526560
  accent: "oklch(0.920 0.038 8)" # #fddbe0
  accent-foreground: "oklch(0.235 0.032 181)" # #0a231f
  destructive: "oklch(0.49 0.18 29)" # #b02018
  destructive-foreground: "oklch(0.987 0.009 70)" # #fffaf4
  border: "oklch(0.85 0.03 62)" # #ddcaba
  input: "oklch(0.59 0.025 178)" # #6e827d
  ring: "oklch(0.235 0.032 181)" # #0a231f
  # Not in shadcn: add these to :root and @theme
  pink-soft: "oklch(0.810 0.109 8)" # #fea3b3
  pink-line: "oklch(0.643 0.184 12)" # #e6516f
  warning: "oklch(0.815 0.163 77)" # #fdb223
  warning-foreground: "oklch(0.235 0.032 181)" # #0a231f
  bar-muted: "oklch(0.84 0.025 62)" # #d7c7ba
typography:
  display: { fontFamily: DynaPuff, fontSize: 32px, fontWeight: 700, lineHeight: 1.15 }
  title: { fontFamily: DynaPuff, fontSize: 24px, fontWeight: 700, lineHeight: 1.2 }
  heading: { fontFamily: DynaPuff, fontSize: 20px, fontWeight: 700, lineHeight: 1.25 }
  body: { fontFamily: Nunito, fontSize: 16px, fontWeight: 500, lineHeight: 1.5 }
  label: { fontFamily: Nunito, fontSize: 16px, fontWeight: 800, lineHeight: 1.25 }
  small: { fontFamily: Nunito, fontSize: 14px, fontWeight: 600, lineHeight: 1.4 }
  receipt: { fontFamily: Spline Sans Mono, fontSize: 15px, fontWeight: 400, lineHeight: 1.4 }
  receipt-strong: { fontFamily: Spline Sans Mono, fontSize: 15px, fontWeight: 700, lineHeight: 1.4 }
  money-input: { fontFamily: Spline Sans Mono, fontSize: 16px, fontWeight: 500, lineHeight: 1.25 }
  share: { fontFamily: Spline Sans Mono, fontSize: 28px, fontWeight: 700, lineHeight: 1.1 }
rounded:
  sm: 8px
  lg: 12px
  xl: 16px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  gutter: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  tap-min: 44px
  control: 48px
  content-max: 480px
  edit-max: 720px
components:
  page: { backgroundColor: "{colors.background}", textColor: "{colors.foreground}", typography: "{typography.body}" }
  button-primary: { backgroundColor: "{colors.primary}", textColor: "{colors.primary-foreground}", typography: "{typography.label}", rounded: "{rounded.lg}", height: "{spacing.control}", padding: 16px }
  button-primary-hover: { backgroundColor: "{colors.pink-soft}", textColor: "{colors.primary-foreground}" }
  button-secondary: { backgroundColor: "{colors.secondary}", textColor: "{colors.secondary-foreground}", typography: "{typography.label}", rounded: "{rounded.lg}", height: "{spacing.control}", padding: 16px }
  button-secondary-hover: { backgroundColor: "{colors.accent}", textColor: "{colors.accent-foreground}" }
  button-destructive: { backgroundColor: "{colors.card}", textColor: "{colors.destructive}", typography: "{typography.label}", rounded: "{rounded.lg}", height: "{spacing.control}", padding: 16px }
  button-destructive-hover: { backgroundColor: "{colors.destructive}", textColor: "{colors.destructive-foreground}" }
  button-disabled: { backgroundColor: "{colors.muted}", textColor: "{colors.muted-foreground}" }
  chip: { backgroundColor: "{colors.card}", textColor: "{colors.card-foreground}", typography: "{typography.label}", rounded: "{rounded.full}", height: "{spacing.control}", padding: 16px }
  chip-selected: { backgroundColor: "{colors.pink-soft}", textColor: "{colors.foreground}" }
  input: { backgroundColor: "{colors.card}", textColor: "{colors.card-foreground}", typography: "{typography.body}", rounded: "{rounded.lg}", height: "{spacing.control}", padding: 12px }
  input-money: { backgroundColor: "{colors.card}", textColor: "{colors.card-foreground}", typography: "{typography.money-input}", height: "{spacing.control}" }
  input-border: { backgroundColor: "{colors.input}", height: 1px }
  receipt: { backgroundColor: "{colors.card}", textColor: "{colors.card-foreground}", typography: "{typography.receipt}", padding: 16px }
  receipt-row-mine: { backgroundColor: "{colors.accent}", textColor: "{colors.accent-foreground}", typography: "{typography.receipt-strong}", rounded: "{rounded.sm}" }
  receipt-row-dimmed: { backgroundColor: "{colors.card}", textColor: "{colors.muted-foreground}" }
  bar: { backgroundColor: "{colors.foreground}", textColor: "{colors.background}", typography: "{typography.share}", padding: 16px }
  bar-label: { backgroundColor: "{colors.foreground}", textColor: "{colors.bar-muted}", typography: "{typography.small}" }
  warning: { backgroundColor: "{colors.warning}", textColor: "{colors.warning-foreground}", typography: "{typography.body}", rounded: "{rounded.lg}", padding: 12px }
  menu: { backgroundColor: "{colors.popover}", textColor: "{colors.popover-foreground}", rounded: "{rounded.xl}" }
  hairline: { backgroundColor: "{colors.border}", height: 1px }
  link-underline: { backgroundColor: "{colors.pink-line}", height: 2px }
  focus-ring: { backgroundColor: "{colors.ring}", size: 3px }
---

# Splitner design system

The values above are the source; the text says how to use them. Where this file and a screen differ, the screen is wrong.
Product terms (participant, share, payer, settled, view link) are defined in `GLOSSARY.md`.

## Overview

A beer poster printed on cream paper: thick ink, two pinks, one amber. It is used at a bar, on a phone, with one hand,
in poor light, after drinks. So the poster's character sits in the headings, the outline and the pink, and everything
people read or tap is large, dark on light, and plain.

- **Light only.** The style is ink on cream paper, and the reference has no dark version. Set `color-scheme: light` and
  remove the `.dark` block, but keep the `@custom-variant dark` line: without it, Tailwind's `dark:` classes inside shadcn
  components follow the phone's dark mode.
- **The ink outline is the signature.** Primary, secondary and selected things carry a 2px ink outline, like the drawings.
- **One pink button per screen**, for the next thing to do.

## Colors

Measured from the reference image (the median of a flat patch): cream paper, ink lettering, the shoes' pink
(`primary`), the large blob (`pink-soft`), the stroke under the wordmark (`pink-line`) and the beer (`warning`).
The rest are derived from those hues, except `destructive`, a brick red kept apart from the pinks.

| Token | Use | Never |
|---|---|---|
| `background`, `foreground` | the page and its text; swapped in the bottom bar | pure black or white |
| `card`, `popover`, `secondary` | the receipt, inputs, chips, menus, secondary buttons | |
| `primary` | the main button's fill | text, icons, large areas |
| `pink-soft` | a selected chip; a glass that was given; the line along separated portions; the main button on hover and press; text selection | text |
| `accent` | the picked participant's items; hover on rows, menus and secondary buttons | the only sign of a state |
| `pink-line` | the 2px underline of links | text of any size, the fill under text |
| `warning` | the fill of a warning, or of what is left to give out, under ink text; the beer in the loading glass, part of a drawing | text, borders, any other decoration |
| `destructive` | errors and deleting | emphasis, amounts owed |
| `muted`, `muted-foreground` | disabled fill; secondary text, placeholders, dimmed items | text on `pink-soft`, `primary`, `warning` |
| `input` | borders that show where a control is, and the receipt's dashed rules | text |
| `border` | dividers that only decorate | the edge of a control |

`globals.css`: each token fills the shadcn variable of the same name. `--radius` is `0.75rem`. Add `--pink-soft`,
`--pink-line`, `--warning`, `--warning-foreground`, `--bar-muted` and `--destructive-foreground`, each with its
`--color-*` line in `@theme inline`. The bar is `bg-foreground text-background`. Delete the `chart-*` and `sidebar-*`
variables: nothing uses them.

### Contrast

WCAG 2 ratios computed from the hex values. AA asks 4.5 for text and 3 for the edges of controls, icons and focus rings.
**Text may only use a pair marked with a ratio in bold.**

| Text ↓ on → | `background` | `card` | `accent` | `muted` | `pink-soft` | `primary` | `warning` | `foreground` |
|---|---|---|---|---|---|---|---|---|
| `foreground` | **14.55** | **15.89** | **12.87** | **12.73** | **8.72** | **6.47** | **9.08** | – |
| `muted-foreground` | **5.46** | **5.96** | **4.83** | **4.78** | 3.27 | 2.43 | 3.41 | 2.66 |
| `destructive` | **6.04** | **6.59** | **5.34** | **5.28** | 3.62 | 2.68 | 3.77 | 2.40 |
| `card` | 1.09 | – | 1.23 | 1.24 | 1.82 | 2.45 | 1.74 | **15.89** |
| `background` | – | 1.09 | 1.13 | 1.14 | 1.66 | 2.24 | 1.60 | **14.55** |
| `bar-muted` | 1.45 | 1.58 | 1.28 | 1.27 | 1.14 | 1.54 | 1.10 | **10.02** |

| State | Ratio | Needs |
|---|---|---|
| Main button: label, then on hover and press | 6.47, 8.72 | 4.5 |
| Secondary button: label, then on hover | 15.89, 12.87 | 4.5 |
| Destructive button: label, then on hover | 6.59, 6.59 | 4.5 |
| Disabled label (AA exempts it; we don't) | 4.78 | 4.5 |
| Placeholder | 5.96 | 4.5 |
| Dimmed item, all its text | 5.96 | 4.5 |
| Picked participant's item: text, then who had it | 12.87, 4.83 | 4.5 |
| Error message on the page, on a card | 6.04, 6.59 | 4.5 |
| Warning text and icon | 9.08 | 4.5 |
| Settled: check and word on the page, a chip, a selected chip | 14.55, 15.89, 8.72 | 4.5 |
| Settled in the bar | 14.55 | 4.5 |
| Bar: amount, then its label | 14.55, 10.02 | 4.5 |
| Edge of an input or chip: against the page, its fill | 3.59, 3.92 | 3 |
| Pink button against the bar | 6.47 | 3 |
| Focus ring: on the page, a card; in the bar | 14.55, 15.89, 14.55 | 3 |
| Link underline on the page, on a card | 3.21, 3.50 | 3 |

**Pink is never text.** `pink-line` on cream is 3.21: enough for an underline or for large text, not for reading. A link is
ink with a pink underline, so no darker pink exists; next to `destructive` it would read as an error.

## Typography

All three families are under the SIL Open Font License 1.1, on Google Fonts and in `next/font/google` (checked in Next
16.5.0), and their `latin` subset draws á é í ó ú ü ñ ¿ ¡ and $.

| Family | Variable | Role |
|---|---|---|
| DynaPuff | `--font-display` | Headings. Closest to the lettering: swollen strokes, round ends, a tilted e |
| Nunito | `--font-sans` | Interface and body. Round stroke ends, and figures of equal width by default |
| Spline Sans Mono | `--font-mono` | Items, amounts and account numbers. The receipt face |

- Nunito and Spline Sans Mono load as variable fonts (no `weight`); DynaPuff with `weight: '700'`, the only one used, which
  is 16 KB lighter. All with `subsets: ['latin']` and the `variable` option.
- Spline Sans Mono loads in `src/app/b/layout.tsx`, not on the home page, which has no amounts.
- Use the text styles above through their classes in `globals.css`: `type-title`, `type-label`, `type-receipt`…
- DynaPuff is for headings of 20px and up: page titles, the bill's name, empty states. Never in buttons, labels, inputs or amounts.
- **The wordmark is a drawing, not DynaPuff text.** Use the image, with "Splitner" as its text alternative.
- Every amount is in Spline Sans Mono, so columns of digits line up. An amount never wraps or gets cut; the name beside it wraps.
- 14px is the smallest size. Inputs are 16px or more, or iOS zooms the page.
- Sentence case everywhere; no all-caps labels.

## Layout

- Design at 390px, then check at 320px and at 1280px. Nothing scrolls sideways.
- One column with a 16px gutter: up to 480px wide on the home page and the view link, 720px on the edit screen.
- **Every control is 48px high; 44 × 44px is the floor**, also for icon buttons, chips, switches and links outside a sentence.
  Neighbouring targets are 8px apart. shadcn's defaults (`h-9`, `size-9`) are too small: change them in the component.
- Spacing: 4 and 8 inside a group, 12 between rows, 24 between groups, 32 and 48 between sections.
- The main action sits in the lower half of the screen, in reach of the thumb. Deleting never sits beside it.

## Elevation & Depth

Flat. Surfaces are told apart by tone and outline. Only what floats over the page (menus, dialogs) has a shadow:
`0 8px 24px oklch(0.235 0.032 181 / 0.18)`. The bottom bar needs none: it is ink.

## Shapes

- 12px for buttons, inputs and warnings; 16px for menus and dialogs; full for chips and switches; 8px for highlighted rows.
- The receipt has square corners and a torn (zigzag) bottom edge. Its rules are dashed, 1px `input`.
- Icons are Lucide, 20px, 2px stroke, in the text's color. No emoji.

## Components

**States, for every control.** Focus: a solid 3px `ring` outline, 2px away from the control, only on `:focus-visible`;
inside the bar it is `background`. Don't use shadcn's `ring-ring/50`. Disabled: `button-disabled` with a 1px dashed
`input` border, no opacity, and nearby text saying what is missing. Loading: the button keeps its width and its label
changes ("Guardando…"). Press looks like hover.

**Never by color alone.** Each state also changes a shape, an icon or words:

| State | Color | And also |
|---|---|---|
| Selected chip | `pink-soft` | 2px ink outline, `aria-pressed`; in the edit picker the plus becomes a check |
| Picked participant's item | `accent` | their part in bold, with "de $18.900" under it |
| Settled | none | circled check and the word "Pagado" (on a chip, the check, with the word for screen readers) |
| Error | `destructive` | alert icon, 2px border and a message that says how to fix it |
| Warning | `warning` | triangle icon and the text |

**Buttons.** Primary: `primary` with ink label and 2px ink outline. Secondary: `card` with the same outline. Destructive:
`card` with a 2px `destructive` outline, filled on hover. A quiet action is a text link or an icon button of 44px or more.
Labels name the action: "Copiar datos", never "OK". In Spanish, "cuenta" is the bill and also an
account, so the button that starts a bill says "Dividir una cuenta", never "Crear cuenta".

**Language switch.** At the bottom of the page, two quiet links: the current language in `label` with a check and no
underline, so it doesn't compete with the pink button.

**Participant picker.** Chips, 48px high, 8px apart, that wrap onto as many rows as needed: no sideways scrolling, no
"more" button, no dropdown. A long name wraps inside its chip. Unselected: `card` with a 1px `input` border. Draw both borders
inside the chip, so nothing moves when it is tapped.
- *Edit screen* (several can be on): one tap per participant. A 20px icon at the start is always there, plus or check.
  Over the chips, what each one pays: "Entre 2: $5.990 cada uno".
- *"Partes iguales" or "Cada uno lo suyo"*: from a quantity of 2, two halves of a `card` box with a 1px `input` border, the
  one in use in ink. The second says how many each had, on 56px chips: a minus (at one, a cross), the name and ×n over what they pay, and
  a plus in an ink circle. With none, the whole chip gives the first. Each chip is always as wide as it can get, so its plus
  never moves from under the finger. The number bounces on each tap.
  Over them, one small glass per unit of the quantity, `pink-soft` once given, up to 24, and "Queda 1 · $3.500" on
  `warning`, or a check and "Todo repartido". With none left, every plus is dashed.
- *"Separar por grupos"*, a quiet link up to a quantity of 6, for groups that shared different ones: "1 de 2" and "2 de 2",
  each with its amount and its own chips, along a 4px `pink-soft` line. "Volver a juntar" undoes it. Past 6 the list is too long to read.
- *Too many*, after the quantity was lowered: "Van 3 de 2: sobra 1.", with the triangle, there and under the item in "La cuenta".
- *View link* (one at a time): "Todos" first, no icon at the start. The check there means settled and goes after the name.
  Once the chips scroll out of sight, a `background` strip at the top holds one chip: the picked name, or "Elige tu nombre", and
  an arrow up. It leads back to them, at once.

**Receipt.** `card` on the page, 16px padding, the bill's name in `title` and the date under it, centered. Each item is
quantity and name on the left and the amount on the right in `receipt`; under them, in `small` and `muted-foreground`, who
had it ("Diego ×2, Javi", never breaking between a name and its ×2, "Todos", or a line for each group, "1 de 2: Ana, Beto") and the discount or "de $27.000". Picking a participant turns their items to
`receipt-row-mine` and the others to `receipt-row-dimmed`: a color, never opacity, so they stay readable. Totals come after a dashed rule:
what was had, less item discounts; the bill discount; the tip with its percentage; and the total, in `receipt-strong`. Every printed line
adds up. Never print a sum of several participants' parts beside an item's price: it can be a peso off.

**How to pay.** Under the receipt, a `card` with each of the payer's transfer details, its label in `small` over it and a copy button at the
right. The RUT and the account number are in `money-input`. "Copiar datos" and the payment link are in the bar.

**Bottom bar.** Fixed, ink, full width, its content as wide as the page column; add `env(safe-area-inset-bottom)` to its
padding, and the bar's height to the page's (on the view link it is `sticky`, after the page's last line, because it grows with a long name). First row: a `bar-label` line over the `share` amount, and the pink button on the right,
with no outline; below 360px wide it loses its icon so both still fit. Then, only when the bill has one, the payment link
(cream outline, its whole domain under it) on a second row; both only for somebody who owes. The button goes under an amount too long to share its row. Nothing else goes in the bar: it is the amount and how to pay it. With nobody picked or nobody added, one line of `body` and no amount. It is an
`aria-live="polite"` region.

**Edit screen.** Two moments, picked with two chips under the bill's name: "La cuenta" writes down what the paper says
(participants, then items, then the tip), "Quién pidió qué" assigns it, with the participant picker under every item.
- Who paid is a quiet "¿Quién pagó?" under the participants. It opens the names as chips, one at a time, with "Nadie todavía"
  last; once picked it closes and says "Pagó Beto".
- Once somebody paid, a quiet "Agregar datos para transferir" under that opens the transfer details and the payment link: one
  column, two from 640px. It closes only when nothing in it is wrong. The bank and the account type are the browser's own list
  (`Select`), dressed as an input with a chevron at the right.
- An item is one row: name, price and "×2", its quantity. Tapping the quantity opens what else an item has, under its row:
  minus and plus, its discount, and deleting. Once it has a discount, a `small` line under the row says how much. What applies to the whole bill goes with the subtotal and the tip: its
  discount is a quiet "Agregar descuento" until somebody asks for it. A percentage then shows "Tope (opcional)" under it.
- Its bottom bar holds the bill's total and the pink button for what comes next: "Repartir", then "Copiar link".
- **Field bar.** On a touch screen, while a field is in use, an ink bar takes the bottom bar's place right above the keyboard:
  "Anterior" at the left and "Siguiente" at the right, 48px high, each half as wide as the screen. On the last field it says "Listo".
- Enter does the same as "Siguiente", in every field. The field in use always stays above the bar.
- A save that fails marks its own field, with "No se guardó." and "Reintentar" under it. It never moves the focus.

**Settling.** With a participant picked, the organizer sees a 48px row between the picker and the receipt: the
participant's name in `label` at the left, "Marcar como pagado" and its switch at the right. The switch is 52 × 32px: off, `card` with a
1px `input` border and an ink thumb; on, `pink-soft` with a 2px ink outline and the thumb on the other side, and the words
change to "Pagado". Nobody else sees the row, and the payer
and whoever has nothing to pay have none. Under a long name, the switch goes on its own line. A change that was not saved goes back, with "No se guardó." under the row.
The bar then says "Pagado a Diego" over the amount, with the circled check, both in `background`. If the share is another now, two lines follow the
receipt's total: "Ya pagó", then "Falta" or "Pagó de más".

**Inputs.** `card`, 1px `input` border, label above in `label`, never only a placeholder. Money: `input-money`,
right-aligned, `inputMode="numeric"`, a fixed `$` at the left, whole pesos, grouped ("12.390") on leaving the field.
A discount: the word at the left, then two chips, % and $, and the field with its unit inside; changing the unit keeps the number.
Quantity and units: a number between two 48px buttons, minus and plus. An error goes under its field.

**Warnings.** A `warning` box where the problem is, triangle first, in ink: "2 ítems por repartir. Faltan
$5.439, propina incluida." On the edit screen an item nobody has also says "Sin asignar" with the triangle.
Texts about an item never agree with it in gender: "Todo repartido", not "Repartidos los 2", which fails with "2 Papas fritas".

**Empty states.** A `heading` that says what will be here, one sentence, and the button that fills it.

**Loading.** Beer foam, in `src/app/foam.css`, `Foam.tsx` and `Skeletons.tsx`. Nobody looks at a blank page.
- *Skeleton*, for a page or a list that is on its way: its real shape and heights in `muted` blocks. A band of `card` foam
  rises through them, the lower ones first, and nudges each as it passes. Cards wear a crown of two layers, `card` over
  `accent`, and bubbles of mixed sizes, one in four `accent`, sway up behind the blocks and pop at the top. When the page
  arrives, the blocks fade and the crown settles in half a second. What doesn't wait, like the home page's drawings, is there from the start.
- *Glass*, for a wait with no page shape to show: creating a bill, once it takes over a second. It fills with beer, foam on
  top, over "Un momento…". Its beer is the one use of amber that is not a warning. It never covers the security check.
- *Buttons*, for a wait inside a page: the page stays, the label changes ("Guardando…"), as in the states above.
- **Nothing flashes.** Nothing shows before 150ms (the glass, one second); what shows stays at least 300ms (the glass, 600ms).
  Until then the tapped link looks pressed. One wait shows one thing: a skeleton never follows the glass.
- Only `transform` and `opacity` move, and it all pauses in a hidden tab. With reduced motion there are no bubbles and
  nothing moves: the blocks and the crown stay. CSS and SVG together stay under 3 KB (gzip).
- Hidden from screen readers, which hear one "Cargando", in the page's language.
- A page that could not be read says so, with "Reintentar". Never an endless skeleton, never the technical reason.
- A page's skeleton changes with the page. **Never add a `loading.tsx`**: see CLAUDE.md.

**Motion.** 150ms ease-out for color changes. Besides the foam and the mascots, two larger movements: a number that a tap just
changed bounces (`animate-pop`: it grows from half its size in 280ms), and the share rises 8px and fades in over 200ms when
another participant is picked. With `prefers-reduced-motion: reduce`, nothing moves.

**The mascots move** in two places, in plain CSS, with no library and no frame drawn by JavaScript:
- *Home page*, in `Mascots.tsx` and `mascots.css`. When the page is opened they jump towards each other, bump fists and end
  side by side, the bottle's arm behind the mug, in 1.4 seconds. Then the mug leans on the bottle and the bottle answers, every
  9 seconds, three times. Coming from another page they are already together, as in the skeleton.
  A mouse that comes over one, or a tap, makes it react for about half a second: the mug leans, waves and its foam wobbles;
  the bottle lifts its glass. What is running finishes first. It is decoration: no role, no focus, the usual cursor.
- *View link's header*. Both hop once (`animate-hop`, 620ms) when the organizer marks somebody as settled; not when it is taken
  back, nor when the page opens. Otherwise still.
- **One animated moment per screen, and none on the edit screen, any form, an empty state or a skeleton.**
- **It never delays anything.** Every control works from the first moment, and the drawing's space never changes.
- Only transforms and `opacity` move, and nothing moves out of sight or in a hidden tab.
- Without JavaScript they still come in. With reduced motion, or if an animation doesn't run, they stand together.
- The drawing is one file under 17 KB (gzip), whatever the number of parts, and what moves it stays under 3 KB.

### Illustrations

"Illustration" means the wordmark, the mug, the bottle, and the image's blob, stars, splashes and rays.

| Place | Wordmark | Mascots |
|---|---|---|
| Home page | yes | yes, one drawing |
| Empty states: no bills yet, bill not found | no | yes, one drawing, up to 200px high |
| View link's header | yes | yes, small: the whole header is at most 96px high, so the chips show without scrolling; on a narrow phone it shrinks |
| Edit screen and every form, including one with no items yet | no | no |
| Preview card of a shared link (`public/brand/link-preview.png`) | yes | yes, one drawing |
| Bottom bar, receipt, buttons, dialogs, errors, warnings, loading | no | no |

One drawing per screen, never behind text, never recolored or cropped. Mascots are decoration (`alt=""`). The pair was redrawn
once, to move, and Felipe approved it on 2026-12-31: `public/brand/README.md` says what. Any other change needs his approval.
The app icon is the one place where the wordmark's S appears alone: in ink on `#fea3b3`, as in `src/app/icon.svg`. The
phone's icon is the same with square corners, because phones round them.
The preview card is one image for every link, 1200 × 630, on `background`: `wordmark.svg` 560px wide at (325, 26), over
the pair as it was before it was redrawn, 592px wide at (312, 215). Both stay inside the centre square (x from 285 to 915), because WhatsApp crops
small previews to it. Keep the file under 300 KB, and give a changed image a new name: chats keep the old one by its address.
To review: list the files that use the brand images. Only the home page, the not-found pages, the view link's header and
`src/lib/linkPreview.ts` may appear.

## Do's and Don'ts

- **Do** check the contrast of every state, not only the page as it loads.
- **Do** write interface text in Spanish (es-CL) and English, and leave room: Spanish runs longer.
- **Don't** add a color, size or font here without its contrast row.
- **Don't** put white or cream text on any pink.
- **Don't** use opacity to dim or disable.
- **Don't** use gradients, colored glows, or a stripe down one side of a box (the line along separated portions is not a box).
