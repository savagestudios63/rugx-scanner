import { checkMetadata } from "@/lib/scanner/metadata";
import { BONK_MINT, dasAssetClean, dasAssetSketchy } from "./__fixtures__/bonk";

const ctx = {
  mint: BONK_MINT,
  heliusApiKey: "k",
  birdeyeApiKey: "k",
  jupiterUrl: "https://jup.test/v6",
};

const mockFetchOk = (async (_url: string) =>
  ({
    ok: true,
    status: 200,
    json: async () => ({
      twitter: "https://x.com/bonk_inu",
      website: "https://bonkcoin.com",
      extensions: {},
    }),
  }) as Response) as unknown as typeof fetch;

describe("checkMetadata", () => {
  it("passes for clean token with socials and off-chain metadata", async () => {
    const r = await checkMetadata(ctx, dasAssetClean as never, mockFetchOk);
    expect(r.severity).toBe("pass");
    expect(r.details.offchainResolved).toBe(true);
    expect(r.details.socials.twitter).toBeTruthy();
    expect(r.details.copycatRisk).toBe("low");
  });

  it("fails for copycat name (contains known brand)", async () => {
    const r = await checkMetadata(ctx, dasAssetSketchy as never, mockFetchOk);
    expect(r.details.name.toLowerCase()).toContain("bonk");
    expect(r.details.copycatRisk).toBe("low");
    const copycat = await checkMetadata(
      ctx,
      {
        ...dasAssetSketchy,
        content: { ...dasAssetSketchy.content, metadata: { name: "Baby Bonk", symbol: "BBONK" } },
      } as never,
      mockFetchOk,
    );
    expect(copycat.details.copycatRisk).toBe("high");
    expect(copycat.severity).toBe("fail");
  });
});
