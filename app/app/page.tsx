import { redirect } from "next/navigation";

import { Workspace } from "@/components/workspace";
import { getCurrentUser } from "@/lib/supabase/auth";
import { getOrCreateProfile } from "@/lib/auth";
import { env } from "@/lib/config";

export const dynamic = "force-dynamic";

export default async function WorkspacePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/?auth_required=1");

  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const sessionUser = {
    name:
      (meta.full_name as string | undefined) ??
      (meta.name as string | undefined) ??
      null,
    email: user.email ?? null,
    avatarUrl:
      (meta.avatar_url as string | undefined) ??
      (meta.picture as string | undefined) ??
      null,
  };

  let tokenLimit = env.defaultTokenLimit;
  let tokensUsed = 0;

  try {
    const profile = await getOrCreateProfile(user);
    tokenLimit = profile.token_limit;
    tokensUsed = profile.tokens_used;
  } catch (error) {
    // The app still renders if the latest schema has not been applied yet.
    console.error("[workspace] profile unavailable", error);
  }

  return (
    <Workspace
      user={sessionUser}
      quota={{
        tokensUsed,
        tokenLimit,
        remaining: Math.max(0, tokenLimit - tokensUsed),
      }}
    />
  );
}
