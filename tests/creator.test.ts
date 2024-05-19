import { checkCreator } from "@/lib/scanner/creator";
import { BONK_MINT } from "./__fixtures__/bonk";
import { birdeyeRule, makeFetch, rpcRule } from "./helpers/mockFetch";

const ctx = {
  mint: BONK_MINT,
  heliusApiKey: "k",
  birdeyeApiKey: "k",
  jupiterUrl: "https://jup.test/v6",
};

function historyOf(mints: string[]) {
  return {
    items: mints.map((m) => ({
      id: m,
      token_info: { supply: 1_000_000 },
      content: { metadata: { name: m } },
    })),
    total: mints.length,
  };
}

describe("checkCreator", () => {
  it("returns info when creator is unknown", async () => {
    const r = await checkCreator(ctx, null);
    expect(r.severity).toBe("info");
    expect(r.details.creator).toBeNull();
  });

  it("passes when prior launches still have liquidity", async () => {
    global.fetch = makeFetch([
      rpcRule(
        "getAssetsByCreator",
        historyOf(["A", "B", "C"]),
      ),
      birdeyeRule(/token_overview/, { liquidity: 100_000 } as object),
    ]);
    const r = await checkCreator(ctx, "CreatorOk");
    expect(r.details.rugCount).toBe(0);
    expect(r.severity).toBe("pass");
  });

  it("fails when most prior launches rugged", async () => {
    global.fetch = makeFetch([
      rpcRule("getAssetsByCreator", historyOf(["X", "Y", "Z"])),
      birdeyeRule(/token_overview/, { liquidity: 0 } as object),
    ]);
    const r = await checkCreator(ctx, "CreatorBad");
    expect(r.details.rugCount).toBe(3);
    expect(r.severity).toBe("fail");
    expect(r.score).toBeLessThan(30);
  });
});
