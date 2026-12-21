// Rebuilds public/snapshot.json from CoinGecko onchain data.
// Without a key: public GeckoTerminal API. With COINGECKO_API_KEY in .env:
// CoinGecko Pro onchain API (same response shape). Key is never printed.
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const DEXES = ["pump-fun", "pumpswap", "raydium-launchlab", "meteora-dbc", "letsbonk-fun", "boop-fun", "moonit", "bags-fm"];
const PAGES = 10;

let key = process.env.COINGECKO_API_KEY || "";
if (!key && existsSync(new URL("../.env", import.meta.url))) {
  const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
  key = (env.match(/^COINGECKO_API_KEY=(.+)$/m) || [])[1]?.trim() || "";
}
const base = key ? "https://pro-api.coingecko.com/api/v3/onchain" : "https://api.geckoterminal.com/api/v2";
const headers = { Accept: "application/json", ...(key ? { "x-cg-pro-api-key": key } : {}) };
console.log(key ? "mode: CoinGecko Pro onchain API" : "mode: public GeckoTerminal API");

const pools = [];
const seen = new Set();
let failures = 0;
for (const dex of DEXES) {
  for (let page = 1; page <= PAGES; page++) {
    const url = `${base}/networks/solana/dexes/${dex}/pools?page=${page}`;
    let data;
    try {
      const res = await fetch(url, { headers, signal: AbortSignal.timeout(30000) });
      if (!res.ok) { failures++; console.error(dex, page, res.status); continue; }
      data = await res.json();
    } catch (e) { failures++; console.error(dex, page, e.message); continue; }
    if (!Array.isArray(data.data)) { failures++; console.error(dex, page, "unexpected response shape"); continue; }
    for (const p of data.data) {
      const a = p.attributes;
      // Volume-sorted pages shift between requests: same pool can repeat.
      if (!a.address || seen.has(a.address)) continue;
      if (!Number.isFinite(Date.parse(a.pool_created_at))) continue;
      seen.add(a.address);
      const finiteOrNull = (v) => { const n = Number(v); return v != null && v !== "" && Number.isFinite(n) ? n : null; };
      pools.push({
        dex, name: a.name, address: a.address, created: a.pool_created_at,
        // Unknown reserve stays null — coercing it to $0 would fake a hollow pool.
        reserve: finiteOrNull(a.reserve_in_usd), vol24: finiteOrNull(a.volume_usd?.h24),
        fdv: finiteOrNull(a.fdv_usd),
        tx24: (a.transactions?.h24?.buys || 0) + (a.transactions?.h24?.sells || 0),
      });
    }
    console.log(dex, page, (data.data || []).length);
    await new Promise((r) => setTimeout(r, 2200)); // stay under public rate limits
  }
}
// A partial snapshot (e.g. public-API 429s) must never replace a good one:
// observed 19 Dec 2026, 44/80 pages rate-limited yet 592 pools overwrote 1,310.
if (failures) { console.error(failures + " page(s) failed — existing snapshot left unchanged; rerun later or use a Pro key"); process.exit(1); }
if (!pools.length) { console.error("no pools collected — existing snapshot left unchanged"); process.exit(1); }
const snapshot = { collected_at: new Date().toISOString(), source: base, pools };
writeFileSync(new URL("../public/snapshot.json", import.meta.url), JSON.stringify(snapshot));
console.log("total pools", pools.length);
