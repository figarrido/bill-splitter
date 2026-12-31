/** Height of the bar at the bottom of the edit screen, over the keyboard or not. */
const BAR = 56;
/** What stays in sight under the field in use: the next row, whole. */
const NEXT_ROW = 72;
/** What the last field needs under it to be placed like the others. */
export const ROOM = BAR + NEXT_ROW;

/** Only the digits of what was typed or pasted: "$4.500" is 4500, and so is "4.500,00". */
export function digits(text: string, max: number): string {
  return text.replace(/[.,]\d{1,2}\s*$/, '').replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, max);
}

/** The fields of the page, in the order Enter goes through them. */
export function pageFields(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('main :is(input, textarea, select)')].filter((field) => !field.closest('[hidden]'));
}

/** Focuses a field and scrolls to it. The browser's own scroll knows nothing of the bar, and comes late on an iPhone. */
export function focusField(field: HTMLElement) {
  field.focus({ preventScroll: true });
  keepInView(field);
}

/**
 * Goes to the next field, or to the one before; past the last one, leaves it, which closes the keyboard.
 * Only call it inside the event of a tap or a key, and never after an await: an iPhone closes the keyboard otherwise.
 */
export function moveFocus(from: HTMLElement, step: 1 | -1) {
  const fields = pageFields();
  const to = fields[fields.indexOf(from) + step] as HTMLElement | undefined;
  if (to) {
    focusField(to);
  } else if (step === 1) {
    from.blur();
  }
}

/** Enter goes forward and Shift + Enter back, in every field that does nothing else with it. */
export function moveOnEnter(e: React.KeyboardEvent<HTMLElement>) {
  if (e.key === 'Enter') {
    e.preventDefault();
    moveFocus(e.currentTarget, e.shiftKey ? -1 : 1);
  }
}

/** Whether a blur leaves `row`. Not when it goes to another of its fields, nor when the person looks at another app. */
export function leaves(row: Element, e: React.FocusEvent): boolean {
  return !row.contains(e.relatedTarget) && document.activeElement !== e.target;
}

/** Scrolls so that the field and the row after it are above the bar, and nothing hides its top. */
export function keepInView(field: Element) {
  const screen = window.visualViewport;
  const top = (screen?.offsetTop ?? 0) + 16;
  const bottom = (screen ? screen.offsetTop + screen.height : window.innerHeight) - ROOM;
  const box = field.getBoundingClientRect();
  // The top wins where both don't fit, as on a phone on its side
  const by = Math.min(Math.max(0, box.bottom - bottom), box.top - top) || Math.min(0, box.top - top);
  if (Math.abs(by) >= 1) {
    window.scrollBy(0, by);
  }
}

/**
 * Keeps the field in view while the keyboard opens and the browser makes its own late scrolls. Chrome for iPhone undoes
 * ours right after a focus. Stops as soon as the person scrolls.
 */
export function holdInView(field: HTMLElement): () => void {
  const timers = [0, 60, 150, 300, 500, 800].map((ms) => setTimeout(() => {
    if (document.activeElement === field) {
      keepInView(field);
    }
  }, ms));
  function stop() {
    timers.forEach(clearTimeout);
    document.removeEventListener('touchmove', stop);
    document.removeEventListener('wheel', stop);
  }
  document.addEventListener('touchmove', stop, { passive: true });
  document.addEventListener('wheel', stop, { passive: true });
  return stop;
}
