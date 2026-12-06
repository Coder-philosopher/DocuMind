import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { resolveRequestContext } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Aggregated dashboard data for the signed-in user: recent query logs,
 * cumulative token cost, and the latest eval run. The public, all-user
 * aggregate lives at /usage and /api/usage.
 */
export async function GET(request: NextRequest) {
  try {
    const context = await resolveRequestContext(request);
    if (!context) {
      return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    }

    const supabase = createServerSupabase();

    let logsQuery = supabase
      .from("query_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);
    let totalsQuery = supabase
      .from("query_logs")
      .select("tokens_in, tokens_out, latency_ms, created_at, query, rerank_fallback")
      .order("created_at", { ascending: true })
      .limit(500);

    if (context.userId) {
      logsQuery = logsQuery.eq("user_id", context.userId);
      totalsQuery = totalsQuery.eq("user_id", context.userId);
    } else {
      logsQuery = logsQuery.is("user_id", null);
      totalsQuery = totalsQuery.is("user_id", null);
    }

    const [logsRes, totalsRes, evalRes] = await Promise.all([
      logsQuery,
      totalsQuery,
      supabase
        .from("eval_runs")
        .select("*")
        .order("run_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    if (logsRes.error) throw new Error(logsRes.error.message);
    if (totalsRes.error) throw new Error(totalsRes.error.message);
    if (evalRes.error) throw new Error(evalRes.error.message);

    const rows = totalsRes.data ?? [];
    const totalTokensIn = rows.reduce((s, r) => s + (r.tokens_in ?? 0), 0);
    const totalTokensOut = rows.reduce((s, r) => s + (r.tokens_out ?? 0), 0);

    const latencyTotals: Record<string, number> = {};
    rows.forEach((r) => {
      const lat = r.latency_ms as Record<string, number> | null;
      for (const [k, v] of Object.entries(lat ?? {})) {
        latencyTotals[k] = (latencyTotals[k] ?? 0) + v;
      }
    });
    const avgLatency =
      rows.length > 0
        ? Math.round(
            rows.reduce((s, r) => {
              const lat = r.latency_ms as Record<string, number> | null;
              const total = Object.values(lat ?? {}).reduce((a, b) => a + b, 0);
              return s + total;
            }, 0) / rows.length
          )
        : 0;

    const rerankFallbacks = rows.filter((r) => r.rerank_fallback).length;

    return NextResponse.json({
      logs: logsRes.data ?? [],
      totals: {
        totalTokensIn,
        totalTokensOut,
        totalQueries: rows.length,
        avgLatencyMs: avgLatency,
        avgTokensPerQuery:
          rows.length > 0
            ? Math.round((totalTokensIn + totalTokensOut) / rows.length)
            : 0,
        totalLatencyMs: Object.values(latencyTotals).reduce((a, b) => a + b, 0),
        latencyBreakdown: latencyTotals,
        avgStageLatency:
          rows.length > 0
            ? Object.fromEntries(
                Object.entries(latencyTotals).map(([k, v]) => [
                  k,
                  Math.round(v / rows.length),
                ])
              )
            : {},
        rerankFallbackCount: rerankFallbacks,
        rerankFallbackPct:
          rows.length > 0 ? Math.round((rerankFallbacks / rows.length) * 100) : 0,
      },
      latestEvalRun: evalRes.data ?? null,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load dashboard" },
      { status: 500 }
    );
  }
}
