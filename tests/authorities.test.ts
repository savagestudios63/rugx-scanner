import { checkAuthorities } from "@/lib/scanner/authorities";
import { BONK_MINT, dasAssetClean, dasAssetSketchy } from "./__fixtures__/bonk";

const ctx = {
  mint: BONK_MINT,
  heliusApiKey: "k",
  birdeyeApiKey: "k",
  jupiterUrl: "https://jup.test/v6",
};

describe("checkAuthorities", () => {
  it("scores a fully renounced + immutable token as pass", async () => {
    const r = await checkAuthorities(ctx, dasAssetClean as never);
    expect(r.severity).toBe("pass");
    expect(r.score).toBe(100);
    expect(r.details.mintRenounced).toBe(true);
    expect(r.details.freezeRenounced).toBe(true);
    expect(r.details.mutable).toBe(false);
  });

  it("scores a live-authority token as fail", async () => {
    const r = await checkAuthorities(ctx, dasAssetSketchy as never);
    expect(r.severity).toBe("fail");
    expect(r.details.mintRenounced).toBe(false);
    expect(r.details.freezeRenounced).toBe(false);
    expect(r.score).toBeLessThan(50);
  });
});
