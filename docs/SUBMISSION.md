# Superteam Earn submission — Long Tail: Analytics, Data & Media

Listing: https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data/
Deadline: 15 Dec 2026, 23:59 UTC. Submit each field below one by one.

## Project name
HalfLife — Solana Launchpad Survival Study

## Description
Most launchpad liquidity dies young. We measured how young. HalfLife sampled 1,310 Solana launchpad pools across 8 venues (Pump.fun, PumpSwap, Raydium LaunchLab, Meteora DBC, LetsBonk.fun, Boop.fun, Moonit, Bags.fm) from CoinGecko onchain data and asked how many still hold real liquidity at 1, 7 and 30 days old. Only 9.9% of pools under a day old hold at least $10,000 of reserve; at 30+ days it is 7.0%, and the median old pool holds about $1.9k. Most old pools are hollow, not dead. Readers can change the liquidity threshold and watch the survival curve recompute, compare venues on a scoreboard with sample sizes shown, read the methodology with its survivorship bias stated plainly, and copy a Markdown brief. Every number traces to an evidence ledger.

## Live demo link
https://cyclone-crypto.github.io/launchpad-halflife/

## GitHub repo
https://github.com/cyclone-crypto/launchpad-halflife

## Demo video
Upload docs/halflife-demo.mp4 (63 seconds) to YouTube, then paste the YouTube link here. The same file is also in the repo at docs/halflife-demo.mp4.

## How CoinGecko API is used
CoinGecko onchain data drives the entire study. The collector reads pools per launchpad venue — creation time, reserve, 24h volume, FDV, transactions — from GET /networks/solana/dexes/{dex}/pools (pages 1-10) via the public GeckoTerminal API, or the CoinGecko Pro onchain API when an Analyst key is set in .env. Pool age, survival shares, medians, venue rankings and findings are computed from that data and recomputed live when the reader changes the liquidity threshold. Attribution to CoinGecko API is shown in the footer, evidence ledger and exported brief.

## How Solana is used
All market data is Solana onchain data (network id solana): launchpad pools, reserves and DEX flow across eight Solana venues. The page also performs a live Solana mainnet RPC liveness check (getSlot) and displays the current slot in the evidence ledger.

## X handle
vectorwaveX

## Notes for Tuan
- No X post required for this track; video goes to YouTube.
- Do not delete the repo, demo or video before winners are announced on 22 Dec 2026.
