import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { soon } from './soon';

const { dest } = vi.hoisted(() => ({ dest: vi.fn() }));
vi.mock('next/headers', () => ({ headers: () => Promise.resolve({ get: (name: string): unknown => (name === 'sec-fetch-dest' ? dest() : null) }) }));

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

const after = (ms: number) => new Promise<string[]>((resolve) => { setTimeout(() => { resolve(['bills']); }, ms); });

it('gives a quick reading whole, and nothing for a slow one, so that its skeleton can go out', async () => {
  dest.mockReturnValue('document');
  const quick = soon(after(100));
  const slow = soon(after(2000));
  await vi.advanceTimersByTimeAsync(2000);
  expect(await quick).toEqual(['bills']);
  expect(await slow).toBeUndefined();
});

it('waits for all of it inside the app, where the browser already shows the skeleton', async () => {
  dest.mockReturnValue('empty');
  const slow = soon(after(2000));
  await vi.advanceTimersByTimeAsync(2000);
  expect(await slow).toEqual(['bills']);
});
