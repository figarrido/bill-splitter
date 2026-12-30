import { cookies, headers } from 'next/headers';

import en from '@/dictionaries/en';
import es, { type Dictionary } from '@/dictionaries/es';

export const LANGUAGE_COOKIE = 'language';
const dictionaries = new Map<string, Dictionary>([['es', es], ['en', en]]);

export const isLanguage = (language: unknown): language is string => dictionaries.has(language as string);

/** The language a browser puts first, as "en"; browsers send them in any order, each with its weight. */
function preferred(acceptLanguage: string): string | undefined {
  const weighted = acceptLanguage.split(',').map((entry) => {
    const [tag, ...params] = entry.trim().toLowerCase().split(';');
    const weight = params.find((param) => param.trim().startsWith('q='))?.split('=')[1];
    return { language: tag.split('-')[0], weight: weight === undefined ? 1 : Number(weight) };
  });
  return weighted.sort((a, b) => b.weight - a.weight)[0]?.language;
}

/** This visitor's texts: in the language they chose, or else the one their browser puts first, or else Spanish. */
export async function getDictionary(): Promise<Dictionary> {
  const chosen = (await cookies()).get(LANGUAGE_COOKIE)?.value;
  return dictionaries.get(chosen ?? '') ?? dictionaries.get(preferred((await headers()).get('accept-language') ?? '') ?? '') ?? es;
}
