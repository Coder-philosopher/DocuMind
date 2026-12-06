/**
 * Small, dependency-free auth/quota helpers shared by server routes, the UI and
 * unit tests. Keeping them separate from the Supabase clients means tests can
 * import them without touching cookies or the network.
 */

export const QUOTA_EXCEEDED_CODE = "quota_exceeded";
export const DEFAULT_TOKEN_LIMIT = 5000;

export function quotaExceededMessage(contactEmail?: string | null): string {
  const base =
    "Usage limit reached. Please tell the admin to reset your quota or contact the developer.";
  const email = (contactEmail ?? "").trim();
  return email ? `${base} (${email})` : base;
}

export function parseAdminEmails(raw: string | null | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(
  email: string | null | undefined,
  adminEmails: string[]
): boolean {
  if (!email) return false;
  return adminEmails.includes(email.trim().toLowerCase());
}

/** Only same-origin, path-relative redirects are allowed after OAuth. */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return "/app";
  return next;
}

export function buildOAuthRedirect(
  origin: string,
  next: string | null | undefined
): string {
  const base = origin.replace(/\/$/, "");
  return `${base}/auth/callback?next=${encodeURIComponent(safeNextPath(next))}`;
}

export function formatTokenCount(value: number): string {
  const n = Number.isFinite(value) ? Math.max(0, value) : 0;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(n);
}
