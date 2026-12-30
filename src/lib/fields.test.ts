import { expect, it } from 'vitest';

import { digits } from './fields';

it.each([
  ['4500', '4500'],
  ['$4.500', '4500'],
  ['CLP 4,500', '4500'],
  ['$ 1.250.000 ', '1250000'],
  ['4.500,00', '4500'],
  ['4500.5', '4500'],
  ['-3e2', '32'],
  ['007', '7'],
  ['0', '0'],
  ['abc', ''],
])('reads %j as %j', (typed, read) => {
  expect(digits(typed, 9)).toBe(read);
});

it('stops at the most digits the field takes', () => {
  expect(digits('1234', 3)).toBe('123');
});
