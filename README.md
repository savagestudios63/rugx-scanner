# rugx-scanner

A Solana token risk scanner. Paste a mint address, get a 0–100 safety score with a
per-check breakdown. Results are cached in Postgres; `re-scan` forces a fresh run.

**NOT FINANCIAL ADVICE.** This tool is a heuristic scanner. It reports publicly
available on-chain signals and a few derived metrics. It cannot detect every scam.
Always verify results yourself before transacting.

## Stack

- Next.js 14 (App Router) + TypeScript + Tailwind
- shadcn/ui-style components + Radix primitives
- d3 (treemap + sparklines)
- Drizzle ORM + Postgres (scan cache)
- Helius RPC (+ DAS API), Birdeye, Jupiter v6 quote API
- `@vercel/og` for OG share cards
- Jest + ts-jest for tests

## Setup

```bash
npm install
cp .env.example .env.local   # fill in HELIUS_API_KEY, BIRDEYE_API_KEY, DATABASE_URL
npm run db:push              # creates `scans` table
npm run dev
```

Environment variables are listed in `.env.example`.

## Project layout

```
app/
  page.tsx                    landing + search
  token/[mint]/page.tsx       report page
  api/scan/route.ts           POST { mint, refresh? } → ScanResult
  api/og/[mint]/route.tsx     OG share card image
lib/
  scanner/
    authorities.ts            mint/freeze/update authority status
    liquidity.ts              LP burn %, locks, holder concentration
    holders.ts                top-10 concentration, dev %, insider bundle
    creator.ts                prior launches → dead-liquidity rate
    honeypot.ts               Jupiter buy+sell round-trip simulation
    metadata.ts               socials, off-chain resolve, copycat entropy
    activity.ts               1h tx/wallets/sell-buy ratio
    types.ts                  shared types
  aggregator.ts               weighted combine → final 0–100
  clients/                    Helius, Birdeye, DAS, Jupiter
  db/                         Drizzle schema + helpers
components/
  search-input.tsx
  score-gauge.tsx             animated radial
  check-accordion.tsx         pass/warn/fail accordion
  holder-treemap.tsx          d3 treemap
  sparkline.tsx               d3 line
  token-report.tsx            composes everything
tests/                        Jest tests with recorded fixtures
```

Each file in `lib/scanner/*.ts` exports a pure async function taking a
`ScanContext` (plus optional pre-fetched data) and returning:

```ts
{ id, title, score, severity, summary, details, durationMs }
```

where `score` is 0–100, `severity ∈ {"pass","warn","fail","info"}`. The aggregator
combines them using the weights below.

## Scoring methodology

Each check returns a raw 0–100 score plus a severity. The aggregator does a
weighted average, then subtracts a penalty when several checks come back `fail`:

| Check        | Weight | What it measures |
| ------------ | -----: | ---------------- |
| authorities  |  0.20  | Mint authority renounced, freeze null, metadata immutable |
| liquidity    |  0.20  | LP burn %, locked %, total liquidity USD, top-LP-holder % |
| holders      |  0.18  | Top-10 concentration %, dev wallet %, insider-bundle % |
| honeypot     |  0.18  | Round-trip retention via Jupiter buy+sell sim, inferred tax |
| creator      |  0.10  | Fraction of creator's prior launches that went to zero liquidity |
| metadata     |  0.07  | Off-chain JSON resolves, socials present, copycat-name entropy |
| activity     |  0.07  | 1h tx count, unique wallets, sell/buy ratio |

**Penalty:** `-2` per `fail`, capped at `-10`. A single fail moves you one grade
down; three or more effectively caps you at ~C.

**Grades:** `A ≥ 85 · B ≥ 70 · C ≥ 55 · D ≥ 40 · F < 40`.

Weights live in `lib/aggregator.ts`; tune them to taste.

### How each check scores

- **authorities** — `mintRenounced` = 50pts, `freezeRenounced` = 35pts,
  `!mutable` = 15pts. Everything adds linearly.
- **liquidity** — 60% of the securedPct (burn + lock), 25pts scaled to $50k
  total liquidity, 15pts if top LP holder ≤ 20%.
- **holders** — banded by top-10 concentration (≤20/35/50/>50), dev %
  (≤2/5/10), insider-bundle % (≤5/15). Insider bundle = largest cluster of
  top-10 owners whose wallet's first signature falls within a 1h window.
- **honeypot** — quotes 0.1 SOL → mint → SOL through Jupiter. `retention ≥ 97%`
  is perfect; falls off sharply below 85%. No sell route ⇒ fail.
- **creator** — fetches up to 50 prior assets by creator, samples 10,
  flags those with < $1k liquidity as rugs. `rugRate = rugs/sampled`.
- **metadata** — 40 base, +15 image, +15 off-chain JSON resolved,
  +10/+5/+10 for twitter/telegram/website, −35/−10 for high/medium copycat.
  Copycat = name contains a known brand ("bonk", "wif", …) but isn't equal to
  it, or Shannon entropy of the name is below 2.0.
- **activity** — base 50 ± banded bonuses/penalties for tx count, unique
  wallets, and sell/buy ratio.

## Known limitations

- **LP lock detection is a stub.** `liquidity.ts` currently reports total pool
  liquidity from Birdeye but does not yet inspect Raydium/Orca pool accounts or
  known locker programs (Streamflow, Team Finance, bonkLOCK, etc.). The `lpBurnPct`
  and `lockedPct` fields exist in the shape and return zero unless you wire in the
  real pool probe. Start in `lib/scanner/liquidity.ts::probeLiquidity`.
- **Insider-bundle detection is coarse.** It clusters owners of top-10 accounts
  by their wallet's first observed signature time within a 1h window. It does
  not trace funding source — wallets all funded from the same source with different
  first-activity times will be missed. A proper implementation needs
  `getSignaturesForAddress` on the funding wallet, then a graph walk.
- **Honeypot simulation is quote-only**, not a full transaction simulation.
  Some tax tokens only fail on `transfer`, not on the swap path. For a stricter
  check, build and `simulateTransaction` a real swap tx against a recent slot.
- **Creator history is shallow.** Prior-launch detection uses DAS
  `getAssetsByCreator`, which misses tokens where the rug creator signed through
  a proxy wallet. Graph-level creator clustering is out of scope here.
- **Activity sell-pressure uses Birdeye's `buy1h`/`sell1h` counters** which are
  counts, not USD volume. Low-priced tokens can swing this metric easily.
- **No rate-limit backoff.** Helius/Birdeye free tiers rate-limit; wire in your
  own retry/backoff before production use.
- **Scan cache is per-mint only.** There's no TTL cleanup cron — old rows accumulate.

## Testing

```bash
npm test
```

Every check under `lib/scanner/*` has a dedicated Jest file in `tests/`. Tests
use recorded fixture responses (`tests/__fixtures__/bonk.ts`) and a
`makeFetch` helper (`tests/helpers/mockFetch.ts`) that matches RPC calls by
method name and Birdeye calls by URL pattern — no network, no wall-clock flake.

## Disclaimer

> **This is NOT financial advice.**
>
> rugx-scanner reports publicly available on-chain signals and heuristics. A
> high score is not a recommendation to buy and a low score is not a recommendation
> to sell. Heuristics can be gamed — a sophisticated scammer can renounce
> authorities, burn LP, and still execute a soft rug by dumping a hidden treasury.
>
> Do your own research. Risk only what you can afford to lose.
