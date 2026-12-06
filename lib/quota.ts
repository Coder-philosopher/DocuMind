import { env } from "@/lib/config";
import { createServerSupabase } from "@/lib/supabase/server";
import { DEFAULT_TOKEN_LIMIT, quotaExceededMessage } from "@/lib/auth-shared";

export { quotaExceededMessage };

export interface QuotaState {
  allowed: boolean;
  tokensUsed: number;
  tokenLimit: number;
  remaining: number;
}

export async function checkQuota(userId: string): Promise<QuotaState> {
  const supabase = createServerSupabase();

  const { data: rpcData, error: rpcError } = await supabase.rpc("check_quota", {
    uid: userId,
  });

  if (!rpcError && rpcData) {
    const row = Array.isArray(rpcData) ? rpcData[0] : rpcData;
    if (row) {
      const tokensUsed = Number(row.tokens_used ?? 0);
      const tokenLimit = Number(row.token_limit ?? env.defaultTokenLimit);
      return {
        allowed: Boolean(row.allowed) && tokensUsed < tokenLimit,
        tokensUsed,
        tokenLimit,
        remaining: Math.max(0, Number(row.remaining ?? tokenLimit - tokensUsed)),
      };
    }
  }

  // Fallback for databases where the RPC has not been installed yet.
  const { data, error } = await supabase
    .from("profiles")
    .select("tokens_used, token_limit")
    .eq("id", userId)
    .maybeSingle();

  if (error) throw new Error(error.message);

  if (!data) {
    const { error: insertError } = await supabase
      .from("profiles")
      .insert({ id: userId, token_limit: env.defaultTokenLimit });
    if (insertError) throw new Error(insertError.message);
  }

  const tokensUsed = Number(data?.tokens_used ?? 0);
  const tokenLimit = Number(data?.token_limit ?? env.defaultTokenLimit ?? DEFAULT_TOKEN_LIMIT);
  return {
    allowed: tokensUsed < tokenLimit,
    tokensUsed,
    tokenLimit,
    remaining: Math.max(0, tokenLimit - tokensUsed),
  };
}

export async function consumeTokens(
  userId: string,
  amount: number
): Promise<{ tokensUsed: number; tokenLimit: number } | null> {
  const safeAmount = Math.max(0, Math.round(Number(amount) || 0));
  if (safeAmount === 0) return null;

  const supabase = createServerSupabase();

  const { data: rpcData, error: rpcError } = await supabase.rpc("consume_tokens", {
    uid: userId,
    amount: safeAmount,
  });

  if (!rpcError && rpcData) {
    const row = Array.isArray(rpcData) ? rpcData[0] : rpcData;
    if (row) {
      return {
        tokensUsed: Number(row.tokens_used ?? 0),
        tokenLimit: Number(row.token_limit ?? env.defaultTokenLimit),
      };
    }
  }

  // Fallback: read-modify-write. Slight race is acceptable for a soft quota.
  const { data: profile } = await supabase
    .from("profiles")
    .select("tokens_used, token_limit")
    .eq("id", userId)
    .maybeSingle();
  const tokensUsed = Number(profile?.tokens_used ?? 0) + safeAmount;
  const tokenLimit = Number(profile?.token_limit ?? env.defaultTokenLimit);
  await supabase
    .from("profiles")
    .update({ tokens_used: tokensUsed, updated_at: new Date().toISOString() })
    .eq("id", userId);

  return { tokensUsed, tokenLimit };
}

export async function resetQuota(
  userId: string,
  tokenLimit?: number
): Promise<{ tokensUsed: number; tokenLimit: number } | null> {
  const supabase = createServerSupabase();
  const patch: Record<string, unknown> = {
    tokens_used: 0,
    updated_at: new Date().toISOString(),
  };
  if (tokenLimit != null && Number.isFinite(tokenLimit)) {
    patch.token_limit = Math.max(0, Math.round(tokenLimit));
  }

  const { data, error } = await supabase
    .from("profiles")
    .update(patch)
    .eq("id", userId)
    .select("tokens_used, token_limit")
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;
  return {
    tokensUsed: Number(data.tokens_used ?? 0),
    tokenLimit: Number(data.token_limit ?? env.defaultTokenLimit),
  };
}
