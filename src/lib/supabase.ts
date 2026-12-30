import { createServerClient } from "@supabase/ssr";
import { type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

import { type Database } from "@/types/database.types";

export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** Only the server reads the app's cookies. */
export const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === "production" };

/**
 * The session's cookie keeps the name it had with the first Supabase project. By default it carries the project's id,
 * so moving to another project would have signed every organizer out of their bills.
 */
export const sessionCookie = { ...cookieOptions, name: "sb-tdoydubsvvrgdvxdbnpn-auth-token" };

/** A client for this request only, acting as the signed-in user, or as a visitor without a session. */
export async function sessionClient(): Promise<SupabaseClient<Database>> {
  const store = await cookies();
  return createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookieOptions: sessionCookie,
    cookies: {
      getAll: () => store.getAll(),
      setAll: (all) => {
        try {
          for (const { name, value, options } of all) {
            store.set(name, value, options);
          }
        } catch {
          // A server component can't write cookies; `src/proxy.ts` has already refreshed the session
        }
      },
    },
  });
}

/** The signed-in user's id, from a verified token. */
export async function userId(supabase: SupabaseClient<Database>): Promise<string | undefined> {
  const { data } = await supabase.auth.getClaims();
  return data?.claims.sub;
}
