import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

import { sessionCookie, supabaseAnonKey, supabaseUrl } from "@/lib/supabase";

/** Renews the organizer's session before the page reads it. It never starts one: opening a view link signs nobody in. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookieOptions: sessionCookie,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (all, headers) => {
        for (const { name, value } of all) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of all) {
          response.cookies.set(name, value, options);
        }
        for (const [name, value] of Object.entries(headers)) {
          response.headers.set(name, value);
        }
      },
    },
  });
  const { error } = await supabase.auth.getClaims();
  if (error) {
    // A token this project didn't sign, as after a move to another one: the refresh token still gets a good one
    await supabase.auth.refreshSession();
  }
  return response;
}

export const config = { matcher: ["/", "/b/:path*", "/bills/:path*"] };
