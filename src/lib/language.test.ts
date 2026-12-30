import { beforeEach, expect, it, vi } from 'vitest';

import { setLanguage } from '@/actions/language';

import { getDictionary } from './language';

const { jar, request } = vi.hoisted(() => ({ jar: new Map<string, string>(), request: { accept: null as string | null } }));
const set = vi.fn((name: string, value: string, _options: object) => jar.set(name, value));
vi.mock('next/headers', () => ({
  cookies: () => Promise.resolve({ get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined), set }),
  headers: () => Promise.resolve({ get: () => request.accept }),
}));

const choose = (language: string) => {
  const form = new FormData();
  form.set('language', language);
  return setLanguage(form);
};

beforeEach(() => {
  jar.clear();
  request.accept = null;
  vi.clearAllMocks();
});

it.each([
  [null, 'es'],
  ['', 'es'],
  ['*', 'es'],
  ['es-CL,es;q=0.9,en;q=0.8', 'es'],
  ['en-US,en;q=0.9,es;q=0.8', 'en'],
  ['EN', 'en'],
  ['es;q=0.5, en-GB;q=0.9', 'en'],
  ['en;q=0.3, es', 'es'],
  // Neither Spanish nor English first: Spanish, even when English comes next
  ['pt-BR,pt;q=0.9,en;q=0.8', 'es'],
  // A language of its own, not English
  ['enm', 'es'],
])('answers a browser that asks for %j in %s', async (accept, lang) => {
  request.accept = accept;
  expect((await getDictionary()).lang).toBe(lang);
});

it('keeps the choice in a cookie the server writes, and it wins over the browser', async () => {
  request.accept = 'en-US';
  await choose('es');
  expect((await getDictionary()).lang).toBe('es');
  expect(set).toHaveBeenCalledWith('language', 'es', expect.objectContaining({ httpOnly: true, maxAge: 31_536_000 }));
});

it('ignores a language it does not have, chosen or in the cookie', async () => {
  await choose('fr');
  expect(set).not.toHaveBeenCalled();
  jar.set('language', 'constructor');
  expect((await getDictionary()).lang).toBe('es');
});
