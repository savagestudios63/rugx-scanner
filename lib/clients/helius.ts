export interface HeliusRpcOptions {
  apiKey?: string;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}

export function heliusRpcUrl(apiKey?: string): string {
  const key = apiKey ?? process.env.HELIUS_API_KEY ?? "";
  return `https://mainnet.helius-rpc.com/?api-key=${key}`;
}

export async function heliusRpc<T = unknown>(
  method: string,
  params: unknown[],
  opts: HeliusRpcOptions = {},
): Promise<T> {
  const f = opts.fetchImpl ?? fetch;
  const url = opts.baseUrl ?? heliusRpcUrl(opts.apiKey);
  const res = await f(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: "rugx", method, params }),
  });
  if (!res.ok) throw new Error(`Helius ${method}: HTTP ${res.status}`);
  const json = (await res.json()) as { result?: T; error?: { message: string } };
  if (json.error) throw new Error(`Helius ${method}: ${json.error.message}`);
  return json.result as T;
}

export async function getTokenLargestAccounts(
  mint: string,
  opts?: HeliusRpcOptions,
) {
  return heliusRpc<{
    value: Array<{ address: string; amount: string; uiAmount: number }>;
  }>("getTokenLargestAccounts", [mint], opts);
}

export async function getTokenSupply(mint: string, opts?: HeliusRpcOptions) {
  return heliusRpc<{
    value: { amount: string; decimals: number; uiAmount: number };
  }>("getTokenSupply", [mint], opts);
}

export async function getAccountInfoParsed(
  address: string,
  opts?: HeliusRpcOptions,
) {
  return heliusRpc<{
    value: {
      data: { parsed?: { info: Record<string, unknown>; type: string } };
      owner: string;
    } | null;
  }>("getAccountInfo", [address, { encoding: "jsonParsed" }], opts);
}

export async function getSignaturesForAddress(
  address: string,
  limit = 1000,
  opts?: HeliusRpcOptions,
) {
  return heliusRpc<
    Array<{ signature: string; blockTime: number | null; err: unknown }>
  >("getSignaturesForAddress", [address, { limit }], opts);
}
