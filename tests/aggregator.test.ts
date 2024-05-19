import { aggregate, WEIGHTS } from "@/lib/aggregator";
import type { CheckResult } from "@/lib/scanner/types";

function ck(
  id: keyof typeof WEIGHTS,
  score: number,
  severity: CheckResult["severity"] = "pass",
): CheckResult {
  return {
    id,
    title: id,
    score,
    severity,
    summary: "",
    details: {},
  };
}

describe("aggregate", () => {
  it("returns 100 when every check is perfect", () => {
    const checks = (Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]).map((k) =>
      ck(k, 100),
    );
    expect(aggregate(checks)).toBe(100);
  });

  it("returns 0 when every check is zero", () => {
    const checks = (Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]).map((k) =>
      ck(k, 0, "fail"),
    );
    expect(aggregate(checks)).toBe(0);
  });

  it("penalizes multiple fails", () => {
    const checks: CheckResult[] = [
      ck("authorities", 100),
      ck("liquidity", 0, "fail"),
      ck("holders", 0, "fail"),
      ck("honeypot", 100),
      ck("creator", 100),
      ck("metadata", 100),
      ck("activity", 100),
    ];
    const penalized = aggregate(checks);
    const unpenalized = aggregate(checks.map((c) => ({ ...c, severity: "pass" as const })));
    expect(penalized).toBeLessThan(unpenalized);
  });
});
