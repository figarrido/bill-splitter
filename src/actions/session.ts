'use server';

import { sessionClient, userId } from '@/lib/supabase';

import type { ActionResult } from '@/types/index';

/**
 * Keeps the session the browser has just started, in cookies the server writes: Safari deletes those a page
 * writes after 7 days, and the organizer's bills would go with them.
 * A session already there stays (another tab may have started it first).
 */
export async function startSession(accessToken: string, refreshToken: string): Promise<ActionResult<null>> {
  try {
    const supabase = await sessionClient();
    if (await userId(supabase)) {
      return { ok: true, data: null };
    }
    const { error } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true, data: null };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Unknown error' };
  }
}
