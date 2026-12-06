import { NextRequest, NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/supabase/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import { getOrCreateProfile, isAdminProfile } from "@/lib/auth";
import { resetQuota } from "@/lib/quota";
import { quotaExceededMessage } from "@/lib/auth-shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Admin-only quota reset.
 *
 *   POST /api/admin/reset
 *   { "email": "user@example.com", "tokenLimit": 5000 }   // reset by email
 *   { "userId": "<uuid>", "tokenLimit": 5000 }            // reset by id
 *
 * Authorization: either `profiles.is_admin = true` or the caller's email is in
 * the comma-separated ADMIN_EMAILS environment variable.
 */
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  try {
    const profile = await getOrCreateProfile(user);
    if (!isAdminProfile(profile, user)) {
      return NextResponse.json(
        {
          error:
            "Admin access required. Add your email to ADMIN_EMAILS or set profiles.is_admin = true.",
        },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const userId = typeof body.userId === "string" ? body.userId.trim() : "";
    const tokenLimit =
      body.tokenLimit == null ? undefined : Number(body.tokenLimit);

    if (!email && !userId) {
      return NextResponse.json(
        { error: "Provide either `email` or `userId`" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabase();
    let targetId = userId;

    if (!targetId) {
      const { data, error } = await supabase
        .from("profiles")
        .select("id")
        .eq("email", email)
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) {
        return NextResponse.json(
          { error: `No profile found for ${email}` },
          { status: 404 }
        );
      }
      targetId = data.id as string;
    }

    const updated = await resetQuota(targetId, tokenLimit);
    if (!updated) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    return NextResponse.json({
      ok: true,
      userId: targetId,
      tokensUsed: updated.tokensUsed,
      tokenLimit: updated.tokenLimit,
      message: quotaExceededMessage(undefined),
    });
  } catch (error) {
    console.error("[admin:reset]", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Reset failed" },
      { status: 500 }
    );
  }
}
