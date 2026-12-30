import { createClient } from "@supabase/supabase-js";

import { startSession } from "@/actions/session";
import { type ActionResult } from "@/types/index";

import { NO_SESSION } from "./messages";

let started: Promise<ActionResult<null>> | undefined;

async function start(): Promise<ActionResult<null>> {
  try {
    // From the browser, not the server: Supabase limits anonymous sign-ins per IP address
    const { auth } = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "", {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await auth.signInAnonymously();
    if (error || !data.session) {
      return { ok: false, error: NO_SESSION };
    }
    const kept = await startSession(data.session.access_token, data.session.refresh_token);
    return kept.ok ? kept : { ok: false, error: NO_SESSION };
  } catch {
    return { ok: false, error: NO_SESSION };
  }
}

/** Signs the visitor in anonymously, once per page load; a failed try can be repeated. */
export async function signIn(): Promise<ActionResult<null>> {
  started ??= start();
  const result = await started;
  if (!result.ok) {
    started = undefined;
  }
  return result;
}
