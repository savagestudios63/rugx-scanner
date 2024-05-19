import { dasGetAsset, type DasAsset } from "../clients/das";
import { shannonEntropy } from "../utils";
import type { CheckResult, ScanContext } from "./types";

export interface MetadataDetails {
  name: string;
  symbol: string;
  hasImage: boolean;
  hasExternalUrl: boolean;
  socials: { twitter?: string; telegram?: string; website?: string };
  offchainResolved: boolean;
  nameEntropy: number;
  symbolEntropy: number;
  copycatRisk: "low" | "medium" | "high";
}

const KNOWN = ["bonk", "wif", "jup", "pyth", "jito", "pepe", "doge", "shib"];

function socialsFromUrl(u: string | undefined): MetadataDetails["socials"] {
  if (!u) return {};
  const out: MetadataDetails["socials"] = {};
  if (/twitter\.com|x\.com/i.test(u)) out.twitter = u;
  else if (/t\.me|telegram/i.test(u)) out.telegram = u;
  else out.website = u;
  return out;
}

export async function checkMetadata(
  ctx: ScanContext,
  asset?: DasAsset,
  fetchImpl: typeof fetch = fetch,
): Promise<CheckResult<MetadataDetails>> {
  const started = Date.now();
  try {
    const a = asset ?? (await dasGetAsset(ctx.mint, { apiKey: ctx.heliusApiKey }));
    const name = a.content?.metadata?.name ?? "";
    const symbol = a.content?.metadata?.symbol ?? a.token_info?.symbol ?? "";
    const hasImage = !!a.content?.links?.image;
    const externalUrl = a.content?.links?.external_url;
    const hasExternalUrl = !!externalUrl;
    const socials = socialsFromUrl(externalUrl);

    let offchainResolved = false;
    const jsonUri = a.content?.json_uri;
    if (jsonUri) {
      try {
        const res = await fetchImpl(jsonUri, { signal: AbortSignal.timeout(3000) });
        offchainResolved = res.ok;
        if (res.ok) {
          const j = (await res.json()) as {
            twitter?: string;
            telegram?: string;
            website?: string;
            extensions?: Record<string, string>;
          };
          const ext = j.extensions ?? {};
          if (j.twitter || ext.twitter) socials.twitter ||= j.twitter ?? ext.twitter;
          if (j.telegram || ext.telegram) socials.telegram ||= j.telegram ?? ext.telegram;
          if (j.website || ext.website) socials.website ||= j.website ?? ext.website;
        }
      } catch {}
    }

    const nameEntropy = shannonEntropy(name.toLowerCase());
    const symbolEntropy = shannonEntropy(symbol.toLowerCase());

    const lowered = name.toLowerCase();
    const mimic = KNOWN.some((k) => lowered.includes(k) && lowered !== k);
    const copycatRisk: MetadataDetails["copycatRisk"] = mimic
      ? "high"
      : nameEntropy < 2.0
        ? "medium"
        : "low";

    let score = 40;
    if (hasImage) score += 15;
    if (offchainResolved) score += 15;
    if (socials.twitter) score += 10;
    if (socials.telegram) score += 5;
    if (socials.website) score += 10;
    if (copycatRisk === "high") score -= 35;
    else if (copycatRisk === "medium") score -= 10;
    score = Math.max(0, Math.min(100, score));

    const severity: CheckResult["severity"] =
      copycatRisk === "high"
        ? "fail"
        : score >= 70
          ? "pass"
          : score >= 45
            ? "warn"
            : "fail";

    const summary =
      `${Object.keys(socials).length} socials · ` +
      (offchainResolved ? "off-chain ok" : "off-chain missing") +
      (copycatRisk === "high" ? " · copycat name" : "");

    return {
      id: "metadata",
      title: "Metadata & socials",
      score,
      severity,
      summary,
      details: {
        name,
        symbol,
        hasImage,
        hasExternalUrl,
        socials,
        offchainResolved,
        nameEntropy,
        symbolEntropy,
        copycatRisk,
      },
      durationMs: Date.now() - started,
    };
  } catch (e) {
    return {
      id: "metadata",
      title: "Metadata & socials",
      score: 0,
      severity: "fail",
      summary: "check failed",
      details: {
        name: "",
        symbol: "",
        hasImage: false,
        hasExternalUrl: false,
        socials: {},
        offchainResolved: false,
        nameEntropy: 0,
        symbolEntropy: 0,
        copycatRisk: "high",
      },
      error: (e as Error).message,
      durationMs: Date.now() - started,
    };
  }
}
