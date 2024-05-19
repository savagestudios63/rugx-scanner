export interface JupiterOptions {
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}

export const SOL_MINT = "So11111111111111111111111111111111111111112";

export interface JupQuote {
  inAmount: string;
  outAmount: string;
  priceImpactPct: string;
  routePlan: Array<{ swapInfo: { label: string } }>;
}

export async function getQuote(
  input: string,
  output: string,
  amount: number | string,
  opts: JupiterOptions = {},
): Promise<JupQuote> {
  const f = opts.fetchImpl ?? fetch;
  const base = opts.baseUrl ?? process.env.JUPITER_API_URL ?? "https://quote-api.jup.ag/v6";
  const url = `${base}/quote?inputMint=${input}&outputMint=${output}&amount=${amount}&slippageBps=100`;
  const res = await f(url);
  if (!res.ok) throw new Error(`Jupiter quote HTTP ${res.status}`);
  return (await res.json()) as JupQuote;
}
