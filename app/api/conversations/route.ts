import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { resolveRequestContext } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const context = await resolveRequestContext(request);
    if (!context) {
      return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    }

    const supabase = createServerSupabase();
    let query = supabase
      .from("conversations")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    query = context.userId
      ? query.eq("user_id", context.userId)
      : query.is("user_id", null);

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return NextResponse.json({ conversations: data ?? [] });
  } catch (error) {
    console.error("[conversations]", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to list conversations" },
      { status: 500 }
    );
  }
}
