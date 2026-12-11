# HalfLife — Solana Launchpad Survival Study

**Most launchpad liquidity dies young. We measured how young.**

HalfLife is a data story about Solana launchpads, built on CoinGecko onchain data. We sampled **1,310 pools across 8 launchpad venues** (Pump.fun, PumpSwap, Raydium LaunchLab, Meteora DBC, LetsBonk.fun, Boop.fun, Moonit, Bags.fm) and asked: at 1, 7 and 30 days old, how many pools still hold at least $10,000 of real liquidity?

Headline findings from the 11 Dec 2026 snapshot:

- **9.9%** of pools under 1 day old hold ≥ $10k (n=958).
- **5.8%** still hold it at 1–7 days (n=207); **7.0%** at 30+ days (n=100).
- The median 30+ day pool holds **~$1.9k** of reserve.
- Most old pools are **hollow, not dead** — still observable onchain, holding almost nothing.

The app lets readers change the "real liquidity" threshold ($1k/$10k/$50k/$100k) and watch the survival curve recompute, ranks every venue with sample sizes shown, names old survivors and old hollow pools, states its methodology and survivorship bias plainly, and exports a copyable Markdown brief. Every number traces to the evidence ledger on the page.

Built during the CoinGecko × Superteam **Long Tail** hackathon (1–15 Dec 2026), Analytics, Data & Media track, as a new standalone project.

## Run it (under 1 minute, no dependencies)

Requires Node.js ≥ 18. No `npm install` needed — zero dependencies.

```bash
cp .env.example .env   # optional: add your CoinGecko Analyst key
npm start              # open http://localhost:4175
```

The study ships with a verified snapshot (`public/snapshot.json`) so it works immediately with no key. Rebuild the snapshot any time:

```bash
npm run collect
```

Without a key the collector uses CoinGecko's public GeckoTerminal API; with `COINGECKO_API_KEY` set in `.env` it uses the CoinGecko Pro onchain API (`pro-api.coingecko.com`, `x-cg-pro-api-key` header). The key is read server-side from `.env` only, never sent to the browser, never committed (`.env` is gitignored).

## How CoinGecko API is used

CoinGecko onchain data drives the entire study:

| Study input | Endpoint |
|---|---|
| Pools per launchpad venue: creation time, reserve, 24h volume, FDV, transactions | `GET /networks/solana/dexes/{dex}/pools?page=1..10` (GeckoTerminal public / CoinGecko Pro onchain) |

Pool age, survival shares, medians, rankings and findings are HalfLife's own computations over that data, recomputed live in the browser when the threshold changes. Data by CoinGecko API — attribution is shown in the page footer, the evidence ledger, and every exported brief.

## How Solana is used

- All market data is **Solana onchain data** (network id `solana`): launchpad pools, reserves and DEX flow across eight Solana venues.
- The page performs a live **Solana mainnet RPC** liveness check (`getSlot` via `api.mainnet-beta.solana.com`) and displays the current slot in the evidence ledger.

## Live demo

**https://cyclone-crypto.github.io/launchpad-halflife/** — static demo with the verified snapshot; threshold explorer, scoreboard, findings, methodology and brief export all run in your browser. No key embedded.

Demo video (63s): [docs/halflife-demo.mp4](docs/halflife-demo.mp4)

## Screenshots

![Headline findings](docs/screenshots/1-headline.png)
![Survival curve by venue](docs/screenshots/2-survival-curve.png)
![Launchpad scoreboard](docs/screenshots/3-scoreboard.png)
![Methodology and limits](docs/screenshots/4-methodology.png)

## Honest limitations

- **Survivorship bias:** pools that vanished entirely are not observable, and volume-sorted sampling over-represents active pools. True cohort survival is lower than the shares shown; the study measures an upper bound and says so on the page.
- **Graduation effect:** PumpSwap pools are Pump.fun graduates, so older buckets inherit pre-selected survivors. Venue comparisons mix selection with venue quality; small old samples are flagged in the table and excluded from the chart.
- A snapshot is a photograph, not a film: re-run the collector to refresh it.

## License

MIT
