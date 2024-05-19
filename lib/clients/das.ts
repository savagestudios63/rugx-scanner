import { heliusRpc, type HeliusRpcOptions } from "./helius";

export interface DasAsset {
  id: string;
  content?: {
    metadata?: { name?: string; symbol?: string; description?: string };
    links?: { image?: string; external_url?: string };
    json_uri?: string;
  };
  authorities?: Array<{ address: string; scopes: string[] }>;
  ownership?: { owner?: string };
  token_info?: {
    supply?: number;
    decimals?: number;
    symbol?: string;
    mint_authority?: string | null;
    freeze_authority?: string | null;
  };
  mutable?: boolean;
  creators?: Array<{ address: string; share: number; verified: boolean }>;
}

export async function dasGetAsset(
  mint: string,
  opts?: HeliusRpcOptions,
): Promise<DasAsset> {
  return heliusRpc<DasAsset>("getAsset", [{ id: mint }], opts);
}

export async function dasGetAssetsByCreator(
  creator: string,
  limit = 100,
  opts?: HeliusRpcOptions,
): Promise<{ items: DasAsset[]; total: number }> {
  return heliusRpc<{ items: DasAsset[]; total: number }>(
    "getAssetsByCreator",
    [{ creatorAddress: creator, onlyVerified: false, page: 1, limit }],
    opts,
  );
}
