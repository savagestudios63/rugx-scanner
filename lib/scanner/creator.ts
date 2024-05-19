import { dasGetAssetsByCreator } from "../clients/das";
import { getTokenOverview } from "../clients/birdeye";
import type { CheckResult, ScanContext } from "./types";

export interface CreatorHistoryRow {
  mint: string;
  name?: string;
  liquidityUsd: number;
  rugged: boolean;
}

export interface CreatorDetails {
  creator: string | null;
  priorLaunches: number;
  rugCount: number;
  rugRate: number;
  sampled: CreatorHistoryRow[];
}

const DEAD_LIQ_THRESHOLD = 1_000;

export async function checkCreator(
  ctx: ScanContext,
  creator: string | null,
): Promise<CheckResult<CreatorDetails>> {
  const started = Date.now();
  if (!creator) {
    return {
      id: "creator",
      title: "Creator history",
      score: 50,
      severity: "info",
      summary: "creator unknown",
      details: { creator: null, priorLaunches: 0, rugCount: 0, rugRate: 0, sampled: [] },
      durationMs: Date.now() - started,
    };
  }

  try {
    const history = await dasGetAssetsByCreator(creator, 50, {
      apiKey: ctx.heliusApiKey,
    });

    const others = history.items.filter(
      (a) => a.id !== ctx.mint && a.token_info?.supply !== undefined,
    );

    const sampleSize = Math.min(others.length, 10);
    const sampled: CreatorHistoryRow[] = [];

    for (let i = 0; i < sampleSize; i++) {
      const a = others[i];
      const o = await getTokenOverview(a.id, { apiKey: ctx.birdeyeApiKey }).catch(
        () => ({ liquidity: 0 } as { liquidity: number }),
      );
      sampled.push({
        mint: a.id,
        name: a.content?.metadata?.name,
        liquidityUsd: o.liquidity ?? 0,
        rugged: (o.liquidity ?? 0) < DEAD_LIQ_THRESHOLD,
      });
    }

    const rugCount = sampled.filter((s) => s.rugged).length;
    const rugRate = sampleSize > 0 ? rugCount / sampleSize : 0;

    let score: number;
    if (sampleSize === 0) score = 60;
    else if (rugRate === 0) score = 95;
    else if (rugRate < 0.2) score = 75;
    else if (rugRate < 0.5) score = 40;
    else score = 10;

    const severity: CheckResult["severity"] =
      rugRate === 0 ? "pass" : rugRate < 0.3 ? "warn" : "fail";

    return {
      id: "creator",
      title: "Creator history",
      score,
      severity,
      summary:
        sampleSize === 0
          ? "no prior launches found"
          : `${rugCount}/${sampleSize} prior launches went to zero liquidity`,
      details: {
        creator,
        priorLaunches: others.length,
        rugCount,
        rugRate,
        sampled,
      },
      durationMs: Date.now() - started,
    };
  } catch (e) {
    return {
      id: "creator",
      title: "Creator history",
      score: 0,
      severity: "fail",
      summary: "check failed",
      details: { creator, priorLaunches: 0, rugCount: 0, rugRate: 0, sampled: [] },
      error: (e as Error).message,
      durationMs: Date.now() - started,
    };
  }
}
