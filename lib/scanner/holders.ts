import {
  getTokenLargestAccounts,
  getTokenSupply,
  getAccountInfoParsed,
  getSignaturesForAddress,
  type HeliusRpcOptions,
} from "../clients/helius";
import type { CheckResult, ScanContext } from "./types";

export interface HolderRow {
  address: string;
  owner: string | null;
  uiAmount: number;
  pct: number;
}

export interface HoldersDetails {
  totalSupply: number;
  top10ConcentrationPct: number;
  devPct: number;
  insiderBundlePct: number;
  top10: HolderRow[];
}

export async function checkHolders(
  ctx: ScanContext,
  opts: { creator?: string | null } = {},
): Promise<CheckResult<HoldersDetails>> {
  const started = Date.now();
  const rpc: HeliusRpcOptions = { apiKey: ctx.heliusApiKey };
  try {
    const [largest, supply] = await Promise.all([
      getTokenLargestAccounts(ctx.mint, rpc),
      getTokenSupply(ctx.mint, rpc),
    ]);

    const totalSupply = supply.value.uiAmount || 1;

    const rows: HolderRow[] = await Promise.all(
      largest.value.slice(0, 10).map(async (acc) => {
        const info = await getAccountInfoParsed(acc.address, rpc).catch(() => null);
        const owner =
          (info?.value?.data?.parsed?.info?.owner as string | undefined) ?? null;
        return {
          address: acc.address,
          owner,
          uiAmount: acc.uiAmount,
          pct: (acc.uiAmount / totalSupply) * 100,
        };
      }),
    );

    const top10ConcentrationPct = rows.reduce((a, r) => a + r.pct, 0);

    const devPct = opts.creator
      ? rows.filter((r) => r.owner === opts.creator).reduce((a, r) => a + r.pct, 0)
      : 0;

    const insiderBundlePct = await estimateInsiderBundle(rows, rpc);

    let score = 0;
    if (top10ConcentrationPct <= 20) score += 55;
    else if (top10ConcentrationPct <= 35) score += 40;
    else if (top10ConcentrationPct <= 50) score += 20;
    else score += 5;

    if (devPct <= 2) score += 25;
    else if (devPct <= 5) score += 15;
    else if (devPct <= 10) score += 5;

    if (insiderBundlePct <= 5) score += 20;
    else if (insiderBundlePct <= 15) score += 10;

    score = Math.min(100, score);

    const severity: CheckResult["severity"] =
      top10ConcentrationPct <= 35 && devPct <= 5 && insiderBundlePct <= 10
        ? "pass"
        : top10ConcentrationPct <= 55
          ? "warn"
          : "fail";

    return {
      id: "holders",
      title: "Holder distribution",
      score,
      severity,
      summary: `top10 ${top10ConcentrationPct.toFixed(1)}% · dev ${devPct.toFixed(1)}% · insiders ${insiderBundlePct.toFixed(1)}%`,
      details: {
        totalSupply,
        top10ConcentrationPct,
        devPct,
        insiderBundlePct,
        top10: rows,
      },
      durationMs: Date.now() - started,
    };
  } catch (e) {
    return {
      id: "holders",
      title: "Holder distribution",
      score: 0,
      severity: "fail",
      summary: "check failed",
      details: {
        totalSupply: 0,
        top10ConcentrationPct: 0,
        devPct: 0,
        insiderBundlePct: 0,
        top10: [],
      },
      error: (e as Error).message,
      durationMs: Date.now() - started,
    };
  }
}

async function estimateInsiderBundle(
  rows: HolderRow[],
  rpc: HeliusRpcOptions,
): Promise<number> {
  const owners = rows
    .map((r) => r.owner)
    .filter((o): o is string => !!o);

  const firstSigs = await Promise.all(
    owners.map(async (o) => {
      const sigs = await getSignaturesForAddress(o, 1, rpc).catch(() => []);
      const first = sigs[sigs.length - 1];
      return { owner: o, blockTime: first?.blockTime ?? 0 };
    }),
  );

  const sorted = [...firstSigs].sort((a, b) => a.blockTime - b.blockTime);
  const WINDOW = 3600;
  let bestCluster = 0;
  for (let i = 0; i < sorted.length; i++) {
    let count = 0;
    for (let j = i; j < sorted.length; j++) {
      if (sorted[j].blockTime - sorted[i].blockTime <= WINDOW) count++;
      else break;
    }
    bestCluster = Math.max(bestCluster, count);
  }

  const clusterOwners = new Set(
    sorted.slice(0, bestCluster).map((x) => x.owner),
  );
  const pct = rows
    .filter((r) => r.owner && clusterOwners.has(r.owner))
    .reduce((a, r) => a + r.pct, 0);
  return pct;
}
