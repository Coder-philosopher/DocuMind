import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";

import { env } from "@/lib/config";

/**
 * Cookie-aware Supabase client for Server Components and Route Handlers.
 * This is the *user* client: it carries the signed-in session and respects
 * Row Level Security. Use `createServerSupabase()` for privileged operations.
 */
export function createAuthServerClient() {
  const cookieStore = cookies();

  return createServerClient(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(
        cookiesToSet: { name: string; value: string; options: CookieOptions }[]
      ) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component (cookies are read-only there).
          // Middleware refreshes the session cookie on every request.
        }
      },
    },
  });
}

export async function getCurrentUser(): Promise<User | null> {
  if (!env.supabaseUrl || !env.supabaseAnonKey) return null;
  try {
    const supabase = createAuthServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user ?? null;
  } catch {
    return null;
  }
}
