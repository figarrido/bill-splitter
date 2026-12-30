import { expect, it } from 'vitest';

import { fill, plural } from './text';

it('fills the gaps of a text as they are, also with a name that looks like a pattern', () => {
  expect(fill('Quitar a {name}', { name: '$& {name}' })).toBe('Quitar a $& {name}');
});

it.each([[1, '1 ítem'], [0, '0 ítems'], [2, '2 ítems']])('counts %i', (count, text) => {
  expect(plural('es-CL', count, { one: '{count} ítem', other: '{count} ítems' })).toBe(text);
});
