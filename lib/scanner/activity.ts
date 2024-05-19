import { getTokenOverview } from "../clients/birdeye";
import type { CheckResult, ScanContext } from "./types";

export interface ActivityDetails {
  txCount1h: number;
  uniqueWallets1h: number;
  buys1h: number;
  sells1h: number;
  buyVolumeUsd1h: number;
  sellVolumeUsd1h: number;
  sellBuyRatio: number;
}

export async function checkActivity(
  ctx: ScanContext,
): Promise<CheckResult<ActivityDetails>> {
  const started = Date.now();
  try {
    const o = await getTokenOverview(ctx.mint, { apiKey: ctx.birdeyeApiKey });
    const buys = o.buy1h ?? 0;
    const sells = o.sell1h ?? 0;
    const tx = o.trade1h ?? buys + sells;
    const unique = o.uniqueWallet1h ?? 0;
    const buyVolumeUsd1h = 0;
    const sellVolumeUsd1h = 0;
    const ratio = buys > 0 ? sells / buys : sells > 0 ? Infinity : 1;

    let score = 50;
    if (tx >= 50) score += 15;
    if (tx >= 200) score += 10;
    if (unique >= 20) score += 10;
    if (unique >= 100) score += 10;
    if (ratio <= 1.2) score += 10;
    if (ratio >= 2.0) score -= 25;
    if (ratio >= 3.0) score -= 15;
    score = Math.max(0, Math.min(100, score));

    const severity: CheckResult["severity"] =
      ratio >= 2.0 ? "fail" : ratio >= 1.5 ? "warn" : score >= 60 ? "pass" : "warn";

    const summary =
      `${tx} tx · ${unique} wallets · ` +
      `sell/buy ${ratio === Infinity ? "∞" : ratio.toFixed(2)} (1h)`;

    return {
      id: "activity",
      title: "On-chain activity",
      score,
      severity,
      summary,
      details: {
        txCount1h: tx,
        uniqueWallets1h: unique,
        buys1h: buys,
        sells1h: sells,
        buyVolumeUsd1h,
        sellVolumeUsd1h,
        sellBuyRatio: ratio === Infinity ? 99 : ratio,
      },
      durationMs: Date.now() - started,
    };
  } catch (e) {
    return {
      id: "activity",
      title: "On-chain activity",
      score: 0,
      severity: "fail",
      summary: "check failed",
      details: {
        txCount1h: 0,
        uniqueWallets1h: 0,
        buys1h: 0,
        sells1h: 0,
        buyVolumeUsd1h: 0,
        sellVolumeUsd1h: 0,
        sellBuyRatio: 1,
      },
      error: (e as Error).message,
      durationMs: Date.now() - started,
    };
  }
}
