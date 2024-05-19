import { checkActivity } from "@/lib/scanner/activity";
import { BONK_MINT, birdeyeDumping, birdeyeHealthy } from "./__fixtures__/bonk";
import { birdeyeRule, makeFetch } from "./helpers/mockFetch";

const ctx = {
  mint: BONK_MINT,
  heliusApiKey: "k",
  birdeyeApiKey: "k",
  jupiterUrl: "https://jup.test/v6",
};

describe("checkActivity", () => {
  it("passes on healthy activity", async () => {
    global.fetch = makeFetch([birdeyeRule(/token_overview/, birdeyeHealthy)]);
    const r = await checkActivity(ctx);
    expect(r.severity).toBe("pass");
    expect(r.details.txCount1h).toBe(340);
  });

  it("fails on heavy sell pressure", async () => {
    global.fetch = makeFetch([birdeyeRule(/token_overview/, birdeyeDumping)]);
    const r = await checkActivity(ctx);
    expect(r.details.sellBuyRatio).toBeGreaterThan(2);
    expect(r.severity).toBe("fail");
  });
});
