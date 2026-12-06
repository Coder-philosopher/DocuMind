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
      .from("documents")
      .select("*")
      .order("uploaded_at", { ascending: false });

    // Signed-in users only ever see their own uploads. The trusted eval client
    // sees only global documents (user_id is null), never other users' files.
    query = context.userId
      ? query.eq("user_id", context.userId)
      : query.is("user_id", null);

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return NextResponse.json({ documents: data ?? [] });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to list documents" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const context = await resolveRequestContext(request);
    if (!context) {
      return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing id" }, { status: 400 });
    }

    const supabase = createServerSupabase();
    let query = supabase.from("documents").delete().eq("id", id);
    query = context.userId
      ? query.eq("user_id", context.userId)
      : query.is("user_id", null);

    const { error } = await query;
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to delete document" },
      { status: 500 }
    );
  }
}
