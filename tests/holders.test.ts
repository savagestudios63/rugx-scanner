import { checkHolders } from "@/lib/scanner/holders";
import {
  BONK_MINT,
  largestAccountsClean,
  largestAccountsConcentrated,
  supplyClean,
} from "./__fixtures__/bonk";
import { rpcRule } from "./helpers/mockFetch";

const ctx = {
  mint: BONK_MINT,
  heliusApiKey: "k",
  birdeyeApiKey: "k",
  jupiterUrl: "https://jup.test/v6",
};

function accountInfoRule() {
  return {
    match: (_url: string, init?: RequestInit) => {
      if (!init?.body) return false;
      try {
        return JSON.parse(init.body as string).method === "getAccountInfo";
      } catch {
        return false;
      }
    },
    body: {
      jsonrpc: "2.0",
      id: "rugx",
      result: {
        value: {
          data: { parsed: { info: { owner: "Owner1" }, type: "account" } },
          owner: "TokenProg",
        },
      },
    },
  };
}

function uniqueOwnerAccountInfoRule() {
  let n = 0;
  return {
    match: (_url: string, init?: RequestInit) => {
      if (!init?.body) return false;
      try {
        return JSON.parse(init.body as string).method === "getAccountInfo";
      } catch {
        return false;
      }
    },
    body: undefined as unknown,
    _dyn: () => ({
      jsonrpc: "2.0",
      id: "rugx",
      result: {
        value: {
          data: { parsed: { info: { owner: `Owner${++n}` }, type: "account" } },
          owner: "TokenProg",
        },
      },
    }),
  };
}

function spreadSigsRule() {
  let n = 0;
  return {
    match: (_url: string, init?: RequestInit) => {
      if (!init?.body) return false;
      try {
        return (
          JSON.parse(init.body as string).method === "getSignaturesForAddress"
        );
      } catch {
        return false;
      }
    },
    body: undefined as unknown,
    _dyn: () => ({
      jsonrpc: "2.0",
      id: "rugx",
      result: [
        { signature: "sig", blockTime: 1_700_000_000 + ++n * 100_000, err: null },
      ],
    }),
  };
}

function dynamicFetch(rules: Array<ReturnType<typeof accountInfoRule> | ReturnType<typeof uniqueOwnerAccountInfoRule> | ReturnType<typeof spreadSigsRule> | ReturnType<typeof rpcRule>>): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input.toString();
    for (const r of rules) {
      const ok = (r as unknown as { match: (u: string, i?: RequestInit) => boolean }).match(url, init);
      if (!ok) continue;
      const body =
        (r as unknown as { _dyn?: () => unknown })._dyn
          ? (r as unknown as { _dyn: () => unknown })._dyn()
          : (r as unknown as { body: unknown }).body;
      return {
        ok: true,
        status: 200,
        json: async () => body,
        text: async () => JSON.stringify(body),
      } as Response;
    }
    throw new Error(`unmatched fetch: ${url}`);
  }) as unknown as typeof fetch;
}

describe("checkHolders", () => {
  it("passes for well-distributed supply", async () => {
    global.fetch = dynamicFetch([
      rpcRule("getTokenLargestAccounts", largestAccountsClean),
      rpcRule("getTokenSupply", supplyClean),
      uniqueOwnerAccountInfoRule(),
      spreadSigsRule(),
    ]);

    const r = await checkHolders(ctx, { creator: null });
    expect(r.details.top10ConcentrationPct).toBeCloseTo(20, 0);
    expect(["pass", "warn"]).toContain(r.severity);
  });

  it("fails on 95% whale concentration", async () => {
    global.fetch = dynamicFetch([
      rpcRule("getTokenLargestAccounts", largestAccountsConcentrated),
      rpcRule("getTokenSupply", { value: { amount: "100", decimals: 0, uiAmount: 100 } }),
      uniqueOwnerAccountInfoRule(),
      spreadSigsRule(),
    ]);

    const r = await checkHolders(ctx, { creator: null });
    expect(r.details.top10ConcentrationPct).toBeGreaterThan(90);
    expect(r.severity).toBe("fail");
    expect(r.score).toBeLessThan(40);
  });
});
