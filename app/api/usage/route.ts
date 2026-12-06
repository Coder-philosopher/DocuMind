import { NextResponse } from "next/server";

import { getPublicUsage } from "@/lib/usage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public, non-identifying token usage across all users. */
export async function GET() {
  const usage = await getPublicUsage();
  return NextResponse.json(usage, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}
