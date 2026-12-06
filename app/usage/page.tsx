"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  Bot,
  Coins,
  Globe2,
  RefreshCw,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatTokenCount } from "@/lib/auth-shared";
import type { PublicUsage } from "@/lib/usage";

export default function UsagePage() {
  const [usage, setUsage] = useState<PublicUsage | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const res = await fetch("/api/usage", { cache: "no-store" });
      if (res.ok) setUsage((await res.json()) as PublicUsage);
    } catch (error) {
      console.error("Failed to load public usage", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const id = window.setInterval(() => void load(), 30_000);
    return () => window.clearInterval(id);
  }, [load]);

  const inputShare =
    usage && usage.totalTokens > 0
      ? Math.round((usage.totalTokensIn / usage.totalTokens) * 100)
      : 0;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center gap-3 px-4 sm:px-6">
          <Link href="/">
            <Button variant="ghost" size="sm" className="-ml-2 gap-1.5">
              <ArrowLeft className="h-4 w-4" /> Home
            </Button>
          </Link>
          <Link href="/" className="ml-2 flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
              D
            </span>
            <span className="font-semibold tracking-tight">DocuMind</span>
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <Badge variant="secondary" className="hidden gap-1 sm:inline-flex">
              <Globe2 className="h-3.5 w-3.5" /> Public · US region
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void load(true)}
              disabled={refreshing}
              className="gap-1.5"
            >
              <RefreshCw className={refreshing ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} />
              Refresh
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary/70">
            Public usage
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Total token consumption
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Live aggregate token usage across every DocuMind account. This page
            shows totals only — never emails, queries or document names.
          </p>
        </div>

        {loading && !usage ? (
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-xl" />
            ))}
          </div>
        ) : (
          <>
            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                icon={<Coins className="h-4 w-4" />}
                label="Total tokens"
                value={formatTokenCount(usage?.totalTokens ?? 0)}
                sub="input + output"
                highlight
              />
              <StatCard
                icon={<Activity className="h-4 w-4" />}
                label="Tokens in"
                value={formatTokenCount(usage?.totalTokensIn ?? 0)}
                sub={`${inputShare}% of total`}
              />
              <StatCard
                icon={<Bot className="h-4 w-4" />}
                label="Tokens out"
                value={formatTokenCount(usage?.totalTokensOut ?? 0)}
                sub={`${100 - inputShare}% of total`}
              />
              <StatCard
                icon={<Users className="h-4 w-4" />}
                label="Accounts"
                value={formatTokenCount(usage?.totalUsers ?? 0)}
                sub="Google sign-in"
              />
            </div>

            <div className="mt-4 grid gap-3 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <Coins className="h-4 w-4 text-primary" /> Token mix
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground">All accounts</p>
                      <p className="text-2xl font-bold tabular-nums">
                        {(usage?.totalTokens ?? 0).toLocaleString()}
                      </p>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {(usage?.totalQueries ?? 0).toLocaleString()} queries
                    </p>
                  </div>
                  <div className="flex h-3 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full bg-sky-500"
                      style={{ width: `${inputShare}%` }}
                      title={`Input ${inputShare}%`}
                    />
                    <div
                      className="h-full bg-emerald-500"
                      style={{ width: `${100 - inputShare}%` }}
                      title={`Output ${100 - inputShare}%`}
                    />
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-sky-500" /> Input
                      tokens
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" /> Output
                      tokens
                    </span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <Bot className="h-4 w-4 text-primary" /> Queries answered
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold tabular-nums">
                    {(usage?.totalQueries ?? 0).toLocaleString()}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Grounded chat turns logged across all users.
                  </p>
                  <p className="mt-4 rounded-md bg-muted/60 px-2 py-1.5 text-[11px] text-muted-foreground">
                    Auto-refreshes every 30 seconds.
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className="mt-4 rounded-xl border border-border/70 p-5 text-sm text-muted-foreground">
              <p className="font-medium text-foreground">What this page does not show</p>
              <p className="mt-1">
                No emails, document names, questions or answers. Those stay
                private to each account. See the{" "}
                <Link href="/privacy" className="underline underline-offset-4 hover:text-foreground">
                  privacy policy
                </Link>{" "}
                for details.
              </p>
            </div>
          </>
        )}
      </main>

      <footer className="border-t border-border/60">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-muted-foreground sm:px-6">
          <span>DocuMind · Aggregate usage, US region</span>
          <div className="flex gap-4">
            <Link href="/" className="hover:text-foreground">
              Home
            </Link>
            <Link href="/privacy" className="hover:text-foreground">
              Privacy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  sub,
  highlight = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  highlight?: boolean;
}) {
  return (
    <Card className={highlight ? "border-primary/30 bg-primary/5" : undefined}>
      <CardContent className="flex items-center gap-3 p-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          {icon}
        </div>
        <div className="min-w-0">
          <p className="truncate text-xs text-muted-foreground">{label}</p>
          <p className="truncate text-xl font-semibold tabular-nums">{value}</p>
          <p className="truncate text-[11px] text-muted-foreground">{sub}</p>
        </div>
      </CardContent>
    </Card>
  );
}
