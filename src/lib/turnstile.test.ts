import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { CHECK_FAILED, CHECK_NOT_LOADED } from './messages';
import { captchaToken } from './turnstile';

type Options = Record<string, unknown> & Record<'callback', (token: string) => void> & Record<string, () => void>;

const render = vi.fn<(box: HTMLElement, options: Options) => string>(() => 'w1');
const remove = vi.fn();
const onWaiting = vi.fn();
const box = document.createElement('div');

const script = () => document.querySelector<HTMLScriptElement>('script[src*="challenges.cloudflare.com"]');
const options = () => render.mock.lastCall?.[1] ?? expect.fail('no widget');
const ask = () => captchaToken('site-key', box, onWaiting);

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  vi.stubGlobal('turnstile', { render, remove });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  script()?.remove();
});

it("loads Cloudflare's script on the first use, and gives the token", async () => {
  vi.stubGlobal('turnstile', undefined);
  const token = ask();
  expect(script()).not.toBeNull();
  vi.stubGlobal('turnstile', { render, remove });
  script()?.dispatchEvent(new Event('load'));
  await vi.advanceTimersByTimeAsync(0);
  options().callback('t1');
  expect(await token).toEqual({ ok: true, data: 't1' });
});

it.each([
  ['is blocked', () => script()?.dispatchEvent(new Event('error'))],
  ['is replaced with an empty one', () => script()?.dispatchEvent(new Event('load'))],
  ['never answers', () => vi.advanceTimersByTime(30_000)],
])('says so when the script %s, and a second try loads it again', async (_, happen) => {
  vi.stubGlobal('turnstile', undefined);
  const first = ask();
  happen();
  expect(await first).toEqual({ ok: false, error: CHECK_NOT_LOADED });
  expect(script()).toBeNull();
  void ask();
  expect(script()).not.toBeNull();
});

it.each(['error-callback', 'expired-callback', 'timeout-callback', 'unsupported-callback'])(
  'says so on %s, and a second try gets a new widget',
  async (event) => {
    const first = ask();
    await vi.advanceTimersByTimeAsync(0);
    options()[event]();
    expect(await first).toEqual({ ok: false, error: CHECK_FAILED });
    expect(remove).toHaveBeenCalledWith('w1');

    const second = ask();
    await vi.advanceTimersByTimeAsync(0);
    options().callback('t2');
    expect(await second).toEqual({ ok: true, data: 't2' });
    expect(render).toHaveBeenCalledTimes(2);
  },
);

it('gives up on a check that never answers, but not while the person is answering it', async () => {
  const token = ask();
  await vi.advanceTimersByTimeAsync(0);
  options()['before-interactive-callback']();
  expect(onWaiting).toHaveBeenLastCalledWith(true);
  await vi.advanceTimersByTimeAsync(120_000);
  expect(remove).not.toHaveBeenCalled();

  options()['after-interactive-callback']();
  expect(onWaiting).toHaveBeenLastCalledWith(false);
  await vi.advanceTimersByTimeAsync(30_000);
  expect(await token).toEqual({ ok: false, error: CHECK_FAILED });
});
