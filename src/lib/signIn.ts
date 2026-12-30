import { createClient } from "@supabase/supabase-js";

import { startSession } from "@/actions/session";
import { type ActionResult } from "@/types/index";

import { CHECK_FAILED, NO_SESSION } from "./messages";
import { captchaToken } from "./turnstile";

let signedIn = false;

/**
 * Signs the visitor in anonymously, once per page load; a failed try can be repeated.
 * `box` and `onWaiting` are for the check that they are a person: see `captchaToken`.
 */
export async function signIn(box: HTMLElement, onWaiting: (waiting: boolean) => void): Promise<ActionResult<null>> {
  if (signedIn) {
    return { ok: true, data: null };
  }
  try {
    // None in local development
    const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    const check = siteKey ? await captchaToken(siteKey, box, onWaiting) : undefined;
    if (check && !check.ok) {
      return check;
    }
    // From the browser, not the server: Supabase limits anonymous sign-ins per IP address
    const { auth } = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "", {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await auth.signInAnonymously(check && { options: { captchaToken: check.data } });
    if (error || !data.session) {
      return { ok: false, error: error?.code === "captcha_failed" ? CHECK_FAILED : NO_SESSION };
    }
    const kept = await startSession(data.session.access_token, data.session.refresh_token);
    signedIn = kept.ok;
    return kept.ok ? kept : { ok: false, error: NO_SESSION };
  } catch {
    return { ok: false, error: NO_SESSION };
  }
}
