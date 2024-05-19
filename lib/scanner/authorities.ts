import { dasGetAsset, type DasAsset } from "../clients/das";
import type { CheckResult, ScanContext } from "./types";

export interface AuthoritiesDetails {
  mintAuthority: string | null;
  freezeAuthority: string | null;
  updateAuthority: string | null;
  mintRenounced: boolean;
  freezeRenounced: boolean;
  mutable: boolean;
}

export async function checkAuthorities(
  ctx: ScanContext,
  asset?: DasAsset,
): Promise<CheckResult<AuthoritiesDetails>> {
  const started = Date.now();
  try {
    const a = asset ?? (await dasGetAsset(ctx.mint, { apiKey: ctx.heliusApiKey }));
    const mintAuthority = a.token_info?.mint_authority ?? null;
    const freezeAuthority = a.token_info?.freeze_authority ?? null;
    const updateAuthority =
      a.authorities?.find((x) => x.scopes.includes("full") || x.scopes.includes("metadata"))
        ?.address ?? null;
    const mutable = a.mutable ?? true;

    const mintRenounced = mintAuthority === null;
    const freezeRenounced = freezeAuthority === null;

    let score = 0;
    if (mintRenounced) score += 50;
    if (freezeRenounced) score += 35;
    if (!mutable) score += 15;

    const severity =
      score >= 85 ? "pass" : score >= 50 ? "warn" : "fail";

    const parts: string[] = [];
    parts.push(mintRenounced ? "mint renounced" : "mint authority active");
    parts.push(freezeRenounced ? "freeze null" : "freeze authority set");
    parts.push(mutable ? "metadata mutable" : "metadata immutable");

    return {
      id: "authorities",
      title: "Authority status",
      score,
      severity,
      summary: parts.join(" · "),
      details: {
        mintAuthority,
        freezeAuthority,
        updateAuthority,
        mintRenounced,
        freezeRenounced,
        mutable,
      },
      durationMs: Date.now() - started,
    };
  } catch (e) {
    return {
      id: "authorities",
      title: "Authority status",
      score: 0,
      severity: "fail",
      summary: "check failed",
      details: {
        mintAuthority: null,
        freezeAuthority: null,
        updateAuthority: null,
        mintRenounced: false,
        freezeRenounced: false,
        mutable: true,
      },
      error: (e as Error).message,
      durationMs: Date.now() - started,
    };
  }
}
