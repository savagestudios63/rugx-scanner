import { checkLiquidity } from "@/lib/scanner/liquidity";
import { BONK_MINT } from "./__fixtures__/bonk";

const ctx = {
  mint: BONK_MINT,
  heliusApiKey: "k",
  birdeyeApiKey: "k",
  jupiterUrl: "https://jup.test/v6",
};

describe("checkLiquidity", () => {
  it("passes when LP is burned and liquidity is deep", async () => {
    const r = await checkLiquidity(ctx, {
      totalLiquidityUsd: 250_000,
      lpBurnPct: 100,
      lockedPct: 0,
      lockerProgram: null,
      topLpHolderPct: 5,
      lpHolderCount: 200,
    });
    expect(r.severity).toBe("pass");
    expect(r.score).toBeGreaterThanOrEqual(85);
  });

  it("fails when LP is unburned and thin", async () => {
    const r = await checkLiquidity(ctx, {
      totalLiquidityUsd: 1_200,
      lpBurnPct: 0,
      lockedPct: 0,
      lockerProgram: null,
      topLpHolderPct: 90,
      lpHolderCount: 2,
    });
    expect(r.severity).toBe("fail");
    expect(r.score).toBeLessThan(30);
  });

  it("warns on partially locked mid-liquidity", async () => {
    const r = await checkLiquidity(ctx, {
      totalLiquidityUsd: 40_000,
      lpBurnPct: 0,
      lockedPct: 70,
      lockerProgram: "streamflow",
      topLpHolderPct: 30,
      lpHolderCount: 12,
    });
    expect(r.severity).toBe("warn");
  });
});
