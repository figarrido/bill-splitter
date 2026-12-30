import { beforeEach, expect, it, vi } from 'vitest';

import { CHECK_FAILED, NO_SESSION } from './messages';

const { captchaToken, signInAnonymously, startSession } = vi.hoisted(() => ({
  captchaToken: vi.fn(),
  signInAnonymously: vi.fn(),
  startSession: vi.fn(),
}));
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ auth: { signInAnonymously } }) }));
vi.mock('@/actions/session', () => ({ startSession }));
vi.mock('./turnstile', () => ({ captchaToken }));

const box = document.createElement('div');

// It remembers a sign-in for the life of the page: each test is a new page
async function newPage(siteKey = 'site-key') {
  vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', siteKey);
  vi.resetModules();
  const { signIn } = await import('./signIn');
  return () => signIn(box, vi.fn());
}

beforeEach(() => {
  vi.resetAllMocks();
  captchaToken.mockResolvedValueOnce({ ok: true, data: 't1' }).mockResolvedValueOnce({ ok: true, data: 't2' });
  signInAnonymously.mockResolvedValue({ data: { session: { access_token: 'a', refresh_token: 'r' } }, error: null });
  startSession.mockResolvedValue({ ok: true, data: null });
});

it('sends the Turnstile token, once per page load', async () => {
  const signIn = await newPage();
  expect(await signIn()).toEqual({ ok: true, data: null });
  expect(await signIn()).toEqual({ ok: true, data: null });
  expect(signInAnonymously.mock.calls).toEqual([[{ options: { captchaToken: 't1' } }]]);
});

it('signs in without Turnstile when there is no site key', async () => {
  const signIn = await newPage('');
  expect(await signIn()).toEqual({ ok: true, data: null });
  expect(captchaToken).not.toHaveBeenCalled();
});

it('signs nobody in when the check fails', async () => {
  captchaToken.mockReset().mockResolvedValue({ ok: false, error: CHECK_FAILED });
  const signIn = await newPage();
  expect(await signIn()).toEqual({ ok: false, error: CHECK_FAILED });
  expect(signInAnonymously).not.toHaveBeenCalled();
});

it('says when Supabase refuses the token, and tries again with a new one', async () => {
  signInAnonymously.mockResolvedValueOnce({ data: { session: null }, error: { code: 'captcha_failed' } });
  const signIn = await newPage();
  expect(await signIn()).toEqual({ ok: false, error: CHECK_FAILED });
  expect(await signIn()).toEqual({ ok: true, data: null });
  expect(signInAnonymously).toHaveBeenLastCalledWith({ options: { captchaToken: 't2' } });
});

it('keeps its own message for any other refusal', async () => {
  signInAnonymously.mockResolvedValue({ data: { session: null }, error: { code: 'over_request_rate_limit' } });
  const signIn = await newPage();
  expect(await signIn()).toEqual({ ok: false, error: NO_SESSION });
});
