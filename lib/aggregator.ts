import { dasGetAsset } from "./clients/das";
import { checkActivity } from "./scanner/activity";
import { checkAuthorities } from "./scanner/authorities";
import { checkCreator } from "./scanner/creator";
import { checkHolders } from "./scanner/holders";
import { checkHoneypot } from "./scanner/honeypot";
import { checkLiquidity, probeLiquidity } from "./scanner/liquidity";
import { checkMetadata } from "./scanner/metadata";
import type { CheckId, CheckResult, ScanContext, ScanResult } from "./scanner/types";
import { clamp, gradeFor } from "./utils";

export const WEIGHTS: Record<CheckId, number> = {
  authorities: 0.2,
  liquidity: 0.2,
  holders: 0.18,
  honeypot: 0.18,
  creator: 0.1,
  metadata: 0.07,
  activity: 0.07,
};

export const DISCLAIMER =
  "NOT FINANCIAL ADVICE. This tool is a heuristic scanner and cannot guarantee safety. Always do your own research.";

export async function runScan(ctx: ScanContext): Promise<ScanResult> {
  const asset = await dasGetAsset(ctx.mint, { apiKey: ctx.heliusApiKey }).catch(
    () => undefined,
  );
  const creator = asset?.creators?.[0]?.address ?? null;
  const probe = await probeLiquidity(ctx).catch(() => undefined);

  const [authorities, liquidity, holders, honeypot, metadata, activity, creatorCheck] =
    await Promise.all([
      checkAuthorities(ctx, asset),
      checkLiquidity(ctx, probe),
      checkHolders(ctx, { creator }),
      checkHoneypot(ctx),
      checkMetadata(ctx, asset),
      checkActivity(ctx),
      checkCreator(ctx, creator),
    ]);

  const checks: CheckResult[] = [
    authorities,
    liquidity,
    holders,
    honeypot,
    creatorCheck,
    metadata,
    activity,
  ];

  const final = aggregate(checks);

  return {
    mint: ctx.mint,
    score: final,
    grade: gradeFor(final),
    checks,
    scannedAt: new Date().toISOString(),
    disclaimer: DISCLAIMER,
  };
}

export function aggregate(checks: CheckResult[]): number {
  let weighted = 0;
  let weightSum = 0;
  for (const c of checks) {
    const w = WEIGHTS[c.id] ?? 0;
    weighted += c.score * w;
    weightSum += w;
  }
  const base = weightSum > 0 ? weighted / weightSum : 0;
  const fails = checks.filter((c) => c.severity === "fail").length;
  const penalty = fails >= 3 ? 10 : fails * 2;
  return clamp(Math.round(base - penalty));
}
