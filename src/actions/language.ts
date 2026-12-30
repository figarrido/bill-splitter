'use server';

import { cookies } from 'next/headers';

import { isLanguage, LANGUAGE_COOKIE } from '@/lib/language';
import { cookieOptions } from '@/lib/supabase';

/**
 * Keeps the language a visitor picks in the switch. Next.js then renders the page again by itself.
 * Returns nothing: a form calls it, with or without JavaScript, and there is nothing to say.
 */
export async function setLanguage(form: FormData): Promise<void> {
  const language = form.get('language');
  if (isLanguage(language)) {
    (await cookies()).set(LANGUAGE_COOKIE, language, { ...cookieOptions, sameSite: 'lax', maxAge: 60 * 60 * 24 * 365 });
  }
}
