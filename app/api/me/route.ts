import { NextResponse } from "next/server";

import { env } from "@/lib/config";
import { getCurrentUser } from "@/lib/supabase/auth";
import { getOrCreateProfile } from "@/lib/auth";
import { DEFAULT_TOKEN_LIMIT, quotaExceededMessage } from "@/lib/auth-shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  try {
    const profile = await getOrCreateProfile(user);
    const remaining = Math.max(0, profile.token_limit - profile.tokens_used);
    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email ?? null,
        name: profile.full_name,
        avatarUrl: profile.avatar_url,
      },
      profile: {
        tokensUsed: profile.tokens_used,
        tokenLimit: profile.token_limit,
        remaining,
        isAdmin: profile.is_admin,
      },
      contactEmail: env.contactEmail || null,
      quotaMessage: quotaExceededMessage(env.contactEmail),
    });
  } catch (error) {
    console.error("[me]", error);
    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email ?? null,
        name: (user.user_metadata?.full_name as string | undefined) ?? null,
        avatarUrl: (user.user_metadata?.avatar_url as string | undefined) ?? null,
      },
      profile: {
        tokensUsed: 0,
        tokenLimit: env.defaultTokenLimit || DEFAULT_TOKEN_LIMIT,
        remaining: env.defaultTokenLimit || DEFAULT_TOKEN_LIMIT,
        isAdmin: false,
      },
      setupRequired: true,
      contactEmail: env.contactEmail || null,
      quotaMessage: quotaExceededMessage(env.contactEmail),
    });
  }
}
