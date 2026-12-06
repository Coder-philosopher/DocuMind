import { NextResponse, type NextRequest } from "next/server";

import { createAuthServerClient } from "@/lib/supabase/auth";
import { safeNextPath } from "@/lib/auth-shared";

export const runtime = "nodejs";

/**
 * Supabase OAuth callback. Google redirects to Supabase, then Supabase redirects
 * here with a one-time `code` that we exchange for a cookie session.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));

  if (code) {
    try {
      const supabase = createAuthServerClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return NextResponse.redirect(`${origin}${next}`);
      }
      console.error("[auth:callback]", error.message);
    } catch (error) {
      console.error("[auth:callback]", error);
    }
  }

  const failure = new URL("/", origin);
  failure.searchParams.set("auth_error", "1");
  failure.searchParams.set("next", next);
  return NextResponse.redirect(failure);
}
