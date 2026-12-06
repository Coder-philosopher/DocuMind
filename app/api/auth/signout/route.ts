import { NextResponse } from "next/server";

import { createAuthServerClient } from "@/lib/supabase/auth";

export const runtime = "nodejs";

export async function POST() {
  try {
    const supabase = createAuthServerClient();
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[auth:signout]", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Sign out failed" },
      { status: 500 }
    );
  }
}
