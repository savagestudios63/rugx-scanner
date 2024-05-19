import { checkHoneypot } from "@/lib/scanner/honeypot";
import { BONK_MINT } from "./__fixtures__/bonk";

const ctx = {
  mint: BONK_MINT,
  heliusApiKey: "k",
  birdeyeApiKey: "k",
  jupiterUrl: "https://jup.test/v6",
};

describe("checkHoneypot", () => {
  it("passes on a healthy round-trip", async () => {
    const probeSol = 100_000_000;
    let callNum = 0;
    global.fetch = (async () => {
      callNum++;
      if (callNum === 1) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            inAmount: String(probeSol),
            outAmount: "1000000",
            priceImpactPct: "0.002",
            routePlan: [{ swapInfo: { label: "Raydium" } }],
          }),
        } as Response;
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          inAmount: "1000000",
          outAmount: String(probeSol - 2_000_000),
          priceImpactPct: "0.003",
          routePlan: [{ swapInfo: { label: "Raydium" } }],
        }),
      } as Response;
    }) as unknown as typeof fetch;

    const r = await checkHoneypot(ctx);
    expect(r.details.canBuy).toBe(true);
    expect(r.details.canSell).toBe(true);
    expect(r.details.roundTripRetentionPct).toBeGreaterThan(95);
    expect(r.severity).toBe("pass");
  });

  it("fails honeypot when sell returns no route", async () => {
    let callNum = 0;
    global.fetch = (async () => {
      callNum++;
      if (callNum === 1) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            inAmount: "100000000",
            outAmount: "1000000",
            priceImpactPct: "0.002",
            routePlan: [],
          }),
        } as Response;
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          inAmount: "1000000",
          outAmount: "0",
          priceImpactPct: "0",
          routePlan: [],
        }),
      } as Response;
    }) as unknown as typeof fetch;

    const r = await checkHoneypot(ctx);
    expect(r.severity).toBe("fail");
    expect(r.details.canSell).toBe(false);
  });

  it("warns on high inferred transfer tax", async () => {
    let callNum = 0;
    global.fetch = (async () => {
      callNum++;
      if (callNum === 1) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            inAmount: "100000000",
            outAmount: "1000000",
            priceImpactPct: "0.01",
            routePlan: [],
          }),
        } as Response;
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          inAmount: "1000000",
          outAmount: "85000000",
          priceImpactPct: "0.01",
          routePlan: [],
        }),
      } as Response;
    }) as unknown as typeof fetch;

    const r = await checkHoneypot(ctx);
    expect(r.severity).toBe("warn");
    expect(r.details.transferTaxPct).toBeGreaterThan(10);
  });
});
