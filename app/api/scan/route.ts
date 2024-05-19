import { NextResponse } from "next/server";
import { z } from "zod";
import { runScan } from "@/lib/aggregator";
import { getCachedScan, isCacheFresh, saveScan } from "@/lib/db";
import type { ScanContext, ScanResult } from "@/lib/scanner/types";
import { isValidSolanaMint } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({
  mint: z.string().refine(isValidSolanaMint, "invalid mint address"),
  refresh: z.boolean().optional(),
});

function buildCtx(mint: string): ScanContext {
  return {
    mint,
    heliusApiKey: process.env.HELIUS_API_KEY,
    birdeyeApiKey: process.env.BIRDEYE_API_KEY,
    jupiterUrl: process.env.JUPITER_API_URL ?? "https://quote-api.jup.ag/v6",
  };
}

export async function POST(req: Request) {
  const json = await req.json().catch(() => ({}));
  const parsed = Body.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { mint, refresh } = parsed.data;
  const ttl = Number(process.env.SCAN_CACHE_TTL_SECONDS ?? 300);

  if (!refresh) {
    const cached = await getCachedScan(mint).catch(() => null);
    if (cached && isCacheFresh(cached, ttl)) {
      return NextResponse.json({ cached: true, result: cached.result as ScanResult });
    }
  }

  const result = await runScan(buildCtx(mint));
  await saveScan(result).catch(() => undefined);
  return NextResponse.json({ cached: false, result });
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const mint = url.searchParams.get("mint") ?? "";
  if (!isValidSolanaMint(mint)) {
    return NextResponse.json({ error: "invalid mint" }, { status: 400 });
  }
  const cached = await getCachedScan(mint).catch(() => null);
  if (cached) {
    return NextResponse.json({ cached: true, result: cached.result as ScanResult });
  }
  return NextResponse.json({ cached: false, result: null });
}
