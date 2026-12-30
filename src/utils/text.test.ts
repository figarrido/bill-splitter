import { expect, it } from 'vitest';

import { fill, formatDate, plural } from './text';

it('fills the gaps of a text as they are, also with a name that looks like a pattern', () => {
  expect(fill('Quitar a {name}', { name: '$& {name}' })).toBe('Quitar a $& {name}');
});

it.each([[1, '1 ítem'], [0, '0 ítems'], [2, '2 ítems']])('counts %i', (count, text) => {
  expect(plural('es-CL', count, { one: '{count} ítem', other: '{count} ítems' })).toBe(text);
});

it("dates a bill with Chile's day, not the server's: this one is from the night of the 26th", () => {
  expect(formatDate('2026-12-27T02:30:00+00:00', 'es-CL')).toBe('26 de diciembre de 2026');
  expect(formatDate('2026-12-27T02:30:00+00:00', 'en-US')).toBe('December 26, 2026');
});
