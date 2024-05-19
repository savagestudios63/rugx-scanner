import { ImageResponse } from "@vercel/og";
import { getCachedScan } from "@/lib/db";
import type { ScanResult } from "@/lib/scanner/types";
import { isValidSolanaMint, shortAddr } from "@/lib/utils";

export const runtime = "nodejs";

function color(score: number): string {
  if (score >= 85) return "#14F195";
  if (score >= 55) return "#FACC15";
  return "#EF4444";
}

export async function GET(
  _req: Request,
  { params }: { params: { mint: string } },
) {
  if (!isValidSolanaMint(params.mint)) {
    return new Response("invalid mint", { status: 400 });
  }

  const cached = await getCachedScan(params.mint).catch(() => null);
  const result = cached?.result as ScanResult | undefined;
  const score = result?.score ?? 0;
  const grade = result?.grade ?? "?";
  const c = color(score);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "#000",
          color: "#eaeaea",
          padding: 64,
          fontFamily: "monospace",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 24,
              height: 24,
              background: "linear-gradient(135deg,#14F195,#9945FF)",
            }}
          />
          <div style={{ fontSize: 24, fontWeight: 600 }}>rugx · scanner</div>
        </div>
        <div
          style={{
            marginTop: 40,
            display: "flex",
            alignItems: "flex-end",
            gap: 40,
          }}
        >
          <div style={{ fontSize: 220, fontWeight: 700, color: c, lineHeight: 1 }}>
            {score}
          </div>
          <div style={{ fontSize: 88, color: c, opacity: 0.9 }}>{grade}</div>
        </div>
        <div style={{ marginTop: 32, fontSize: 28, color: "#999" }}>
          {shortAddr(params.mint, 8)}
        </div>
        <div style={{ marginTop: "auto", fontSize: 20, color: "#666" }}>
          NOT FINANCIAL ADVICE · heuristic scanner
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
