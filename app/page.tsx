import { getCurrentUser } from "@/lib/supabase/auth";
import { getPublicUsage } from "@/lib/usage";
import { safeNextPath } from "@/lib/auth-shared";
import { LandingPage } from "@/components/landing/landing-page";

export const dynamic = "force-dynamic";

export default async function Home({
  searchParams,
}: {
  searchParams?: { next?: string; auth_error?: string };
}) {
  const [user, usage] = await Promise.all([getCurrentUser(), getPublicUsage()]);

  const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
  const sessionUser = user
    ? {
        name:
          (meta.full_name as string | undefined) ??
          (meta.name as string | undefined) ??
          null,
        email: user.email ?? null,
        avatarUrl:
          (meta.avatar_url as string | undefined) ??
          (meta.picture as string | undefined) ??
          null,
      }
    : null;

  return (
    <LandingPage
      signedIn={Boolean(user)}
      user={sessionUser}
      usage={usage}
      authError={searchParams?.auth_error === "1"}
      next={safeNextPath(searchParams?.next)}
    />
  );
}
