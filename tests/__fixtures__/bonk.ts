export const BONK_MINT = "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263";

export const dasAssetClean = {
  id: BONK_MINT,
  content: {
    metadata: { name: "Bonk", symbol: "BONK", description: "The dog coin." },
    links: { image: "https://img.test/bonk.png", external_url: "https://bonkcoin.com" },
    json_uri: "https://meta.test/bonk.json",
  },
  authorities: [{ address: "Auth111", scopes: ["full"] }],
  token_info: {
    supply: 100_000_000_000_000,
    decimals: 5,
    symbol: "BONK",
    mint_authority: null,
    freeze_authority: null,
  },
  mutable: false,
  creators: [{ address: "CreatorBonk111", share: 100, verified: true }],
};

export const dasAssetSketchy = {
  id: "SketchMint1111111111111111111111111111111111",
  content: {
    metadata: { name: "BONK", symbol: "BONK", description: "" },
    links: {},
  },
  authorities: [{ address: "Auth222", scopes: ["full"] }],
  token_info: {
    supply: 1_000_000,
    decimals: 6,
    symbol: "BONK",
    mint_authority: "MintAuthority111",
    freeze_authority: "FreezeAuthority111",
  },
  mutable: true,
  creators: [{ address: "CreatorSketch111", share: 100, verified: false }],
};

export const largestAccountsClean = {
  value: [
    { address: "A1", amount: "5000000000000", uiAmount: 5 },
    { address: "A2", amount: "4000000000000", uiAmount: 4 },
    { address: "A3", amount: "3000000000000", uiAmount: 3 },
    { address: "A4", amount: "2000000000000", uiAmount: 2 },
    { address: "A5", amount: "1000000000000", uiAmount: 1 },
    { address: "A6", amount: "1000000000000", uiAmount: 1 },
    { address: "A7", amount: "1000000000000", uiAmount: 1 },
    { address: "A8", amount: "1000000000000", uiAmount: 1 },
    { address: "A9", amount: "1000000000000", uiAmount: 1 },
    { address: "A10", amount: "1000000000000", uiAmount: 1 },
  ],
};

export const largestAccountsConcentrated = {
  value: [
    { address: "W1", amount: "80", uiAmount: 80 },
    { address: "W2", amount: "5", uiAmount: 5 },
    { address: "W3", amount: "3", uiAmount: 3 },
    { address: "W4", amount: "2", uiAmount: 2 },
    { address: "W5", amount: "1", uiAmount: 1 },
    { address: "W6", amount: "1", uiAmount: 1 },
    { address: "W7", amount: "1", uiAmount: 1 },
    { address: "W8", amount: "1", uiAmount: 1 },
    { address: "W9", amount: "1", uiAmount: 1 },
    { address: "W10", amount: "1", uiAmount: 1 },
  ],
};

export const supplyClean = {
  value: { amount: "10000000000000", decimals: 5, uiAmount: 100 },
};

export const birdeyeHealthy = {
  price: 0.00001,
  liquidity: 250_000,
  mc: 500_000,
  supply: 100_000_000_000,
  v1hUSD: 120_000,
  trade1h: 340,
  buy1h: 180,
  sell1h: 160,
  uniqueWallet1h: 210,
};

export const birdeyeDumping = {
  price: 0.00001,
  liquidity: 8_000,
  mc: 50_000,
  supply: 100_000_000_000,
  v1hUSD: 2000,
  trade1h: 22,
  buy1h: 5,
  sell1h: 40,
  uniqueWallet1h: 9,
};
