"use client";

import { useCallback, useEffect, useState } from "react";
import { Coins, TriangleAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatTokenCount } from "@/lib/auth-shared";

export interface QuotaSnapshot {
  tokensUsed: number;
  tokenLimit: number;
  remaining: number;
}

export function QuotaBadge({ initial }: { initial?: QuotaSnapshot }) {
  const [quota, setQuota] = useState<QuotaSnapshot | null>(initial ?? null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/me", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.profile) {
        setQuota({
          tokensUsed: Number(data.profile.tokensUsed ?? 0),
          tokenLimit: Number(data.profile.tokenLimit ?? 0),
          remaining: Number(data.profile.remaining ?? 0),
        });
      }
    } catch {
      /* keep the last known value */
    }
  }, []);

  useEffect(() => {
    void load();
    const handler = () => void load();
    window.addEventListener("documind:quota-changed", handler);
    return () => window.removeEventListener("documind:quota-changed", handler);
  }, [load]);

  if (!quota) return null;

  const low = quota.remaining <= Math.max(100, quota.tokenLimit * 0.1);
  const empty = quota.remaining <= 0;
  const pct = quota.tokenLimit > 0 ? quota.remaining / quota.tokenLimit : 0;

  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge
            variant={empty ? "destructive" : low ? "warning" : "secondary"}
            className="hidden h-7 cursor-default gap-1.5 px-2 font-medium sm:inline-flex"
          >
            {empty ? (
              <TriangleAlert className="h-3.5 w-3.5" />
            ) : (
              <Coins className="h-3.5 w-3.5" />
            )}
            {empty ? "Limit reached" : `${formatTokenCount(quota.remaining)} tokens left`}
          </Badge>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-xs">
          <p className="font-medium">
            {formatTokenCount(quota.tokensUsed)} / {formatTokenCount(quota.tokenLimit)} tokens used
          </p>
          <div className="mt-1.5 h-1.5 w-48 overflow-hidden rounded-full bg-primary-foreground/20">
            <div
              className="h-full rounded-full bg-primary-foreground"
              style={{ width: `${Math.max(2, Math.min(100, pct * 100))}%` }}
            />
          </div>
          <p className="mt-1.5 opacity-80">
            {empty
              ? "Ask the admin to reset your quota or contact the developer."
              : "Every account has a limited token budget."}
          </p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
