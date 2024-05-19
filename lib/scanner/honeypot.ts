import { getQuote, SOL_MINT } from "../clients/jupiter";
import type { CheckResult, ScanContext } from "./types";

export interface HoneypotDetails {
  canBuy: boolean;
  canSell: boolean;
  buyImpactPct: number;
  sellImpactPct: number;
  transferTaxPct: number;
  roundTripRetentionPct: number;
}

export async function checkHoneypot(
  ctx: ScanContext,
): Promise<CheckResult<HoneypotDetails>> {
  const started = Date.now();
  const jupOpts = { baseUrl: ctx.jupiterUrl };
  const LAMPORTS_PER_SOL = 1_000_000_000;
  const probeSol = 0.1 * LAMPORTS_PER_SOL;

  try {
    const buy = await getQuote(SOL_MINT, ctx.mint, probeSol, jupOpts).catch(() => null);
    if (!buy || !buy.outAmount || buy.outAmount === "0") {
      return fail("cannot buy — no route", Date.now() - started);
    }

    const sell = await getQuote(ctx.mint, SOL_MINT, buy.outAmount, jupOpts).catch(
      () => null,
    );
    if (!sell || !sell.outAmount || sell.outAmount === "0") {
      return {
        id: "honeypot",
        title: "Honeypot simulation",
        score: 0,
        severity: "fail",
        summary: "buy succeeds, sell fails — likely honeypot",
        details: {
          canBuy: true,
          canSell: false,
          buyImpactPct: parseFloat(buy.priceImpactPct || "0") * 100,
          sellImpactPct: 0,
          transferTaxPct: 0,
          roundTripRetentionPct: 0,
        },
        durationMs: Date.now() - started,
      };
    }

    const roundTripRetention = (Number(sell.outAmount) / probeSol) * 100;
    const inferredTax = Math.max(0, 100 - roundTripRetention);

    let score = 0;
    if (roundTripRetention >= 97) score = 100;
    else if (roundTripRetention >= 93) score = 85;
    else if (roundTripRetention >= 85) score = 65;
    else if (roundTripRetention >= 70) score = 40;
    else score = 15;

    const severity: CheckResult["severity"] =
      roundTripRetention >= 93 ? "pass" : roundTripRetention >= 80 ? "warn" : "fail";

    return {
      id: "honeypot",
      title: "Honeypot simulation",
      score,
      severity,
      summary: `round-trip retention ${roundTripRetention.toFixed(1)}% · inferred tax ${inferredTax.toFixed(1)}%`,
      details: {
        canBuy: true,
        canSell: true,
        buyImpactPct: parseFloat(buy.priceImpactPct || "0") * 100,
        sellImpactPct: parseFloat(sell.priceImpactPct || "0") * 100,
        transferTaxPct: inferredTax,
        roundTripRetentionPct: roundTripRetention,
      },
      durationMs: Date.now() - started,
    };
  } catch (e) {
    return {
      id: "honeypot",
      title: "Honeypot simulation",
      score: 0,
      severity: "fail",
      summary: "check failed",
      details: {
        canBuy: false,
        canSell: false,
        buyImpactPct: 0,
        sellImpactPct: 0,
        transferTaxPct: 0,
        roundTripRetentionPct: 0,
      },
      error: (e as Error).message,
      durationMs: Date.now() - started,
    };
  }
}

function fail(summary: string, durationMs: number): CheckResult<HoneypotDetails> {
  return {
    id: "honeypot",
    title: "Honeypot simulation",
    score: 0,
    severity: "fail",
    summary,
    details: {
      canBuy: false,
      canSell: false,
      buyImpactPct: 0,
      sellImpactPct: 0,
      transferTaxPct: 0,
      roundTripRetentionPct: 0,
    },
    durationMs,
  };
}
