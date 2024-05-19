export interface BirdeyeOptions {
  apiKey?: string;
  fetchImpl?: typeof fetch;
}

const BASE = "https://public-api.birdeye.so";

async function be<T>(path: string, opts: BirdeyeOptions = {}): Promise<T> {
  const f = opts.fetchImpl ?? fetch;
  const key = opts.apiKey ?? process.env.BIRDEYE_API_KEY ?? "";
  const res = await f(`${BASE}${path}`, {
    headers: { "X-API-KEY": key, "x-chain": "solana" },
  });
  if (!res.ok) throw new Error(`Birdeye ${path}: HTTP ${res.status}`);
  const json = (await res.json()) as { success: boolean; data: T };
  if (!json.success) throw new Error(`Birdeye ${path}: request failed`);
  return json.data;
}

export async function getTokenOverview(mint: string, opts?: BirdeyeOptions) {
  return be<{
    price: number;
    liquidity: number;
    mc: number;
    supply: number;
    v1hUSD?: number;
    trade1h?: number;
    buy1h?: number;
    sell1h?: number;
    uniqueWallet1h?: number;
  }>(`/defi/token_overview?address=${mint}`, opts);
}

export async function getPriceHistory(
  mint: string,
  fromTs: number,
  toTs: number,
  type: "1H" | "15m" | "5m" = "1H",
  opts?: BirdeyeOptions,
) {
  return be<{ items: Array<{ unixTime: number; value: number }> }>(
    `/defi/history_price?address=${mint}&address_type=token&type=${type}&time_from=${fromTs}&time_to=${toTs}`,
    opts,
  );
}
