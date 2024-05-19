import { getTokenOverview } from "../clients/birdeye";
import type { CheckResult, ScanContext } from "./types";

export interface LiquidityDetails {
  totalLiquidityUsd: number;
  lpBurnPct: number;
  lockedPct: number;
  lockerProgram: string | null;
  topLpHolderPct: number;
  lpHolderCount: number;
}

export interface LiquidityProbe {
  totalLiquidityUsd: number;
  lpBurnPct: number;
  lockedPct: number;
  lockerProgram: string | null;
  topLpHolderPct: number;
  lpHolderCount: number;
}

export async function probeLiquidity(
  ctx: ScanContext,
): Promise<LiquidityProbe> {
  const overview = await getTokenOverview(ctx.mint, { apiKey: ctx.birdeyeApiKey }).catch(
    () => ({ liquidity: 0 } as { liquidity: number }),
  );
  return {
    totalLiquidityUsd: overview.liquidity ?? 0,
    lpBurnPct: 0,
    lockedPct: 0,
    lockerProgram: null,
    topLpHolderPct: 0,
    lpHolderCount: 0,
  };
}

export async function checkLiquidity(
  ctx: ScanContext,
  probe?: LiquidityProbe,
): Promise<CheckResult<LiquidityDetails>> {
  const started = Date.now();
  try {
    const p = probe ?? (await probeLiquidity(ctx));

    const securedPct = Math.min(100, p.lpBurnPct + p.lockedPct);
    let score = 0;
    score += Math.round(securedPct * 0.6);
    score += p.totalLiquidityUsd >= 50_000 ? 25 : Math.round((p.totalLiquidityUsd / 50_000) * 25);
    score += p.topLpHolderPct <= 20 ? 15 : p.topLpHolderPct <= 50 ? 8 : 0;
    score = Math.min(100, score);

    const severity: CheckResult["severity"] =
      securedPct >= 90 && p.totalLiquidityUsd >= 25_000
        ? "pass"
        : securedPct >= 50
          ? "warn"
          : "fail";

    const summary =
      `${p.lpBurnPct.toFixed(0)}% burned · ` +
      `${p.lockedPct.toFixed(0)}% locked · ` +
      `$${Math.round(p.totalLiquidityUsd).toLocaleString()} liq`;

    return {
      id: "liquidity",
      title: "LP status",
      score,
      severity,
      summary,
      details: p,
      durationMs: Date.now() - started,
    };
  } catch (e) {
    return {
      id: "liquidity",
      title: "LP status",
      score: 0,
      severity: "fail",
      summary: "check failed",
      details: {
        totalLiquidityUsd: 0,
        lpBurnPct: 0,
        lockedPct: 0,
        lockerProgram: null,
        topLpHolderPct: 0,
        lpHolderCount: 0,
      },
      error: (e as Error).message,
      durationMs: Date.now() - started,
    };
  }
}
