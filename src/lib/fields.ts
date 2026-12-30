/** Room the bar at the bottom of the edit screen takes, over the keyboard or not, and some air. */
const BAR = 88;

/** Only the digits of what was typed or pasted: "$4.500" is 4500, and so is "4.500,00". */
export function digits(text: string, max: number): string {
  return text.replace(/[.,]\d{1,2}\s*$/, '').replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, max);
}

/** The fields of the page, in the order Enter goes through them. */
export function pageFields(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('main :is(input, textarea)')].filter((field) => !field.closest('[hidden]'));
}

/**
 * Goes to the next field, or to the one before; past the last one, leaves it, which closes the keyboard.
 * Only call it inside the event of a tap or a key, and never after an await: an iPhone closes the keyboard otherwise.
 */
export function moveFocus(from: HTMLElement, step: 1 | -1) {
  const fields = pageFields();
  const to = fields[fields.indexOf(from) + step] as HTMLElement | undefined;
  if (to) {
    to.focus();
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

/** Scrolls so that neither the keyboard nor the bar covers the field: the browser counts the first, at most. */
export function keepInView(field: Element) {
  const screen = window.visualViewport;
  const bottom = (screen ? screen.offsetTop + screen.height : window.innerHeight) - BAR;
  const hidden = field.getBoundingClientRect().bottom - bottom;
  if (hidden > 0) {
    window.scrollBy(0, hidden);
  }
}
