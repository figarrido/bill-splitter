import { expect, it, vi } from 'vitest';

import { digits, keepInView, ROOM } from './fields';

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

it.each([
  ['under the bar, up to where the next row fits', { top: 350, bottom: 398 }, 398 - (400 - ROOM)],
  ['above the screen, down to it', { top: -40, bottom: 8 }, -56],
  ['in sight with room under it, not at all', { top: 100, bottom: 148 }, 0],
  ['taller than what is left, only up to its top', { top: 60, bottom: 500 }, 44],
])('scrolls to a field %s', (_, box, by) => {
  vi.stubGlobal('visualViewport', { offsetTop: 0, height: 400 });
  const scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => { /* jsdom can't */ });
  keepInView({ getBoundingClientRect: () => box } as unknown as Element);
  expect(scrollBy.mock.calls.at(-1)?.[1] ?? 0).toBe(by);
  scrollBy.mockRestore();
  vi.unstubAllGlobals();
});
