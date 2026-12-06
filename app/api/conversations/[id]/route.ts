import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { resolveRequestContext } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const context = await resolveRequestContext(request);
    if (!context) {
      return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    }

    const supabase = createServerSupabase();
    let convQuery = supabase.from("conversations").select("*").eq("id", params.id);
    convQuery = context.userId
      ? convQuery.eq("user_id", context.userId)
      : convQuery.is("user_id", null);

    const { data: conversation, error: convError } = await convQuery.maybeSingle();
    if (convError) throw new Error(convError.message);
    if (!conversation) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

    const { data: messages, error: msgError } = await supabase
      .from("messages")
      .select("*")
      .eq("conversation_id", params.id)
      .order("created_at", { ascending: true });
    if (msgError) throw new Error(msgError.message);

    return NextResponse.json({ conversation, messages: messages ?? [] });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load conversation" },
      { status: 500 }
    );
  }
}
