import { createServerSupabase } from "@/lib/supabase/server";

export interface PublicUsage {
  totalTokens: number;
  totalTokensIn: number;
  totalTokensOut: number;
  totalQueries: number;
  totalUsers: number;
  generatedAt: string;
}

const EMPTY_USAGE: PublicUsage = {
  totalTokens: 0,
  totalTokensIn: 0,
  totalTokensOut: 0,
  totalQueries: 0,
  totalUsers: 0,
  generatedAt: new Date(0).toISOString(),
};

/**
 * Aggregate, non-identifying usage across every user. Backed by the
 * `public_usage()` SQL function so it is not limited by PostgREST row caps.
 */
export async function getPublicUsage(): Promise<PublicUsage> {
  try {
    const supabase = createServerSupabase();

    const { data, error } = await supabase.rpc("public_usage");
    if (!error && data) {
      const row = (Array.isArray(data) ? data[0] : data) as
        | Record<string, unknown>
        | undefined;
      if (row) {
        const totalTokensIn = Number(row.total_tokens_in ?? 0);
        const totalTokensOut = Number(row.total_tokens_out ?? 0);
        return {
          totalTokens: Number(row.total_tokens ?? totalTokensIn + totalTokensOut),
          totalTokensIn,
          totalTokensOut,
          totalQueries: Number(row.total_queries ?? 0),
          totalUsers: Number(row.total_users ?? 0),
          generatedAt: new Date().toISOString(),
        };
      }
    }

    // Fallback for databases that have not run the latest schema yet.
    const [logsRes, usersRes] = await Promise.all([
      supabase.from("query_logs").select("tokens_in, tokens_out"),
      supabase.from("profiles").select("id", { count: "exact", head: true }),
    ]);

    if (logsRes.error) throw new Error(logsRes.error.message);

    const rows = logsRes.data ?? [];
    const totalTokensIn = rows.reduce((sum, row) => sum + Number(row.tokens_in ?? 0), 0);
    const totalTokensOut = rows.reduce((sum, row) => sum + Number(row.tokens_out ?? 0), 0);

    return {
      totalTokens: totalTokensIn + totalTokensOut,
      totalTokensIn,
      totalTokensOut,
      totalQueries: rows.length,
      totalUsers: usersRes.count ?? 0,
      generatedAt: new Date().toISOString(),
    };
  } catch (error) {
    console.error("[usage] failed to load public usage", error);
    return { ...EMPTY_USAGE, generatedAt: new Date().toISOString() };
  }
}
