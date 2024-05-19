"use client";

import useSWR from "swr";
import { useState } from "react";
import { CheckAccordion } from "./check-accordion";
import { HolderTreemap } from "./holder-treemap";
import { ScoreGauge } from "./score-gauge";
import { Sparkline } from "./sparkline";
import type { HoldersDetails } from "@/lib/scanner/holders";
import type { ScanResult } from "@/lib/scanner/types";
import { shortAddr } from "@/lib/utils";

interface ApiResp {
  cached: boolean;
  result: ScanResult;
}

async function fetcher(url: string, body: unknown): Promise<ApiResp> {
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

export function TokenReport({ mint }: { mint: string }) {
  const [refreshing, setRefreshing] = useState(false);
  const { data, error, isLoading, mutate } = useSWR<ApiResp>(
    ["/api/scan", mint],
    ([u, m]) => fetcher(u as string, { mint: m }),
    { revalidateOnFocus: false },
  );

  async function refresh() {
    setRefreshing(true);
    try {
      const r = await fetcher("/api/scan", { mint, refresh: true });
      await mutate(r, false);
    } finally {
      setRefreshing(false);
    }
  }

  if (error) {
    return (
      <div className="rounded-lg border border-severity-fail/40 bg-severity-fail/5 text-severity-fail p-6">
        scan failed: {(error as Error).message}
      </div>
    );
  }

  if (isLoading || !data) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-6">
        <div className="h-[260px] rounded-lg border border-border bg-panel animate-pulse-soft" />
        <div className="space-y-2">
          {Array.from({ length: 7 }).map((_, i) => (
            <div
              key={i}
              className="h-14 rounded-lg border border-border bg-panel animate-pulse-soft"
            />
          ))}
        </div>
      </div>
    );
  }

  const { result } = data;
  const holders =
    (result.checks.find((c) => c.id === "holders")?.details as
      | HoldersDetails
      | undefined) ?? null;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs text-muted mono">mint</div>
          <div className="mono text-sm break-all">{mint}</div>
          <div className="mt-2 text-xs text-muted mono">
            scanned {new Date(result.scannedAt).toLocaleString()}
            {data.cached && " · cached"}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={refresh}
            disabled={refreshing}
            className="rounded-md px-3 py-2 text-xs font-medium border border-border hover:border-accent-green/50 transition-colors"
          >
            {refreshing ? "re-scanning…" : "re-scan"}
          </button>
          <a
            href={`/api/og/${mint}`}
            target="_blank"
            rel="noreferrer"
            className="rounded-md px-3 py-2 text-xs font-medium border border-border hover:border-accent-purple/50 transition-colors"
          >
            share card
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-6">
        <div className="flex flex-col items-center rounded-lg border border-border bg-panel p-6">
          <ScoreGauge score={result.score} grade={result.grade} />
          <p className="mt-4 text-xs text-muted text-center leading-relaxed">
            {result.disclaimer}
          </p>
        </div>
        <div>
          <CheckAccordion checks={result.checks} />
        </div>
      </div>

      {holders && holders.top10.length > 0 && (
        <div className="rounded-lg border border-border bg-panel p-6">
          <div className="flex items-baseline justify-between mb-3">
            <h3 className="text-sm font-medium">Top holders</h3>
            <div className="text-xs text-muted mono">
              top10 {holders.top10ConcentrationPct.toFixed(1)}%
            </div>
          </div>
          <HolderTreemap holders={holders.top10.map((h) => ({ address: h.address, pct: h.pct }))} />
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-lg border border-border bg-panel p-4">
          <Sparkline
            label="price · last 24h (placeholder — connect Birdeye history)"
            color="#14F195"
            points={demoPoints(60)}
          />
        </div>
        <div className="rounded-lg border border-border bg-panel p-4">
          <Sparkline
            label="liquidity · last 24h"
            color="#9945FF"
            points={demoPoints(60)}
          />
        </div>
      </div>

      <p className="text-xs text-muted">
        Scanning {shortAddr(mint, 6)} — limitations and methodology in the{" "}
        <a href="/#methodology" className="underline">
          README
        </a>
        .
      </p>
    </div>
  );
}

function demoPoints(n: number): { t: number; v: number }[] {
  const arr: { t: number; v: number }[] = [];
  let v = 1;
  for (let i = 0; i < n; i++) {
    v += (Math.sin(i / 3) + (Math.random() - 0.5)) * 0.05;
    arr.push({ t: i, v });
  }
  return arr;
}
