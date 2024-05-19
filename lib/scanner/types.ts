export type Severity = "pass" | "warn" | "fail" | "info";

export type CheckId =
  | "authorities"
  | "liquidity"
  | "holders"
  | "creator"
  | "honeypot"
  | "metadata"
  | "activity";

export interface CheckResult<D = Record<string, unknown>> {
  id: CheckId;
  title: string;
  score: number;
  severity: Severity;
  summary: string;
  details: D;
  durationMs?: number;
  error?: string;
}

export interface ScanResult {
  mint: string;
  score: number;
  grade: "A" | "B" | "C" | "D" | "F";
  checks: CheckResult[];
  scannedAt: string;
  disclaimer: string;
}

export interface ScanContext {
  mint: string;
  heliusApiKey?: string;
  birdeyeApiKey?: string;
  jupiterUrl: string;
}
