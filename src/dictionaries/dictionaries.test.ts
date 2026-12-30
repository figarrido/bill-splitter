import { expect, it } from 'vitest';

import en from './en';
import es, { type Dictionary } from './es';

/** Every text with the path to it: { "errors.unexpected": "…" }. */
function texts(value: object, path = ''): Record<string, string> {
  return Object.fromEntries(
    Object.entries(value).flatMap(([key, text]: [string, unknown]) =>
      typeof text === 'object' && text !== null
        ? Object.entries(texts(text, `${path}${key}.`))
        : [[`${path}${key}`, String(text)]],
    ),
  );
}
const placeholders = (dictionary: Dictionary) =>
  Object.entries(texts(dictionary)).map(([path, text]) => [path, text.match(/\{\w+\}/g) ?? []]);

it('fails the typecheck when a text is missing', () => {
  const { unexpected: _, ...errors } = en.errors;
  // @ts-expect-error without this error, `pnpm typecheck` fails here: a missing text would go unnoticed
  const incomplete: Dictionary = { ...en, errors };
  expect(incomplete).toBeDefined();
});

it('has the same texts, with the same gaps to fill, in both languages', () => {
  expect(placeholders(en)).toEqual(placeholders(es));
});

it('has no empty text', () => {
  expect(Object.entries({ ...texts(es), ...texts(en) }).filter(([, text]) => !text.trim())).toEqual([]);
});
