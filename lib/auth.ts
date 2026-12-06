import type { NextRequest } from "next/server";
import type { User } from "@supabase/supabase-js";

import { env } from "@/lib/config";
import { createServerSupabase } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/auth";
import {
  DEFAULT_TOKEN_LIMIT,
  isAdminEmail,
  parseAdminEmails,
} from "@/lib/auth-shared";

export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  tokens_used: number;
  token_limit: number;
  is_admin: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface RequestContext {
  /** null means a trusted eval/service request with global (unscoped) access. */
  userId: string | null;
  isEval: boolean;
  user: User | null;
}

function normaliseProfile(row: Record<string, unknown>): Profile {
  return {
    id: String(row.id),
    email: (row.email as string | null) ?? null,
    full_name: (row.full_name as string | null) ?? null,
    avatar_url: (row.avatar_url as string | null) ?? null,
    tokens_used: Number(row.tokens_used ?? 0),
    token_limit: Number(row.token_limit ?? DEFAULT_TOKEN_LIMIT),
    is_admin: Boolean(row.is_admin),
    created_at: row.created_at as string | undefined,
    updated_at: row.updated_at as string | undefined,
  };
}

function displayNameFromUser(user: User): string | null {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  return (
    (meta.full_name as string | undefined) ??
    (meta.name as string | undefined) ??
    null
  );
}

function avatarFromUser(user: User): string | null {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  return (
    (meta.avatar_url as string | undefined) ??
    (meta.picture as string | undefined) ??
    null
  );
}

/**
 * Fetches the profile row, creating it if the auth trigger is not installed
 * (or the user predates the trigger). Never resets existing token counters.
 */
export async function getOrCreateProfile(user: User): Promise<Profile> {
  const supabase = createServerSupabase();

  const { data: existing, error: selectError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (selectError) throw new Error(selectError.message);
  if (existing) {
    const profile = normaliseProfile(existing);
    const admin = isAdminEmail(user.email, parseAdminEmails(env.adminEmails));
    return { ...profile, is_admin: profile.is_admin || admin };
  }

  const { data: created, error: insertError } = await supabase
    .from("profiles")
    .insert({
      id: user.id,
      email: user.email ?? null,
      full_name: displayNameFromUser(user),
      avatar_url: avatarFromUser(user),
      token_limit: env.defaultTokenLimit,
    })
    .select("*")
    .single();

  if (insertError) {
    // Another concurrent request may have created it first.
    const { data: raced } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();
    if (raced) return normaliseProfile(raced);
    throw new Error(insertError.message);
  }

  const profile = normaliseProfile(created);
  const admin = isAdminEmail(user.email, parseAdminEmails(env.adminEmails));
  return { ...profile, is_admin: profile.is_admin || admin };
}

export async function getProfileById(userId: string): Promise<Profile | null> {
  const supabase = createServerSupabase();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? normaliseProfile(data) : null;
}

export function isAdminProfile(
  profile: Profile | null,
  user: User | null
): boolean {
  if (profile?.is_admin) return true;
  return isAdminEmail(user?.email, parseAdminEmails(env.adminEmails));
}

/**
 * Resolve the caller for an API request.
 *
 * - `Authorization: Bearer <EVAL_API_KEY>` grants trusted global access for the
 *   offline Ragas harness (no per-user data, no quota).
 * - Otherwise the Supabase session cookie must be valid.
 */
export async function resolveRequestContext(
  request: NextRequest
): Promise<RequestContext | null> {
  const authHeader = request.headers.get("authorization") ?? "";
  if (env.evalApiKey && authHeader === `Bearer ${env.evalApiKey}`) {
    return { userId: null, isEval: true, user: null };
  }

  const user = await getCurrentUser();
  if (!user) return null;
  return { userId: user.id, isEval: false, user };
}
