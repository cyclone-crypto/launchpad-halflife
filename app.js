const BUCKETS = [
  { id: "d1", label: "<1 day", min: 0, max: 1 },
  { id: "d7", label: "1–7 days", min: 1, max: 7 },
  { id: "d30", label: "7–30 days", min: 7, max: 30 },
  { id: "d30p", label: "30+ days", min: 30, max: Infinity },
];
const VENUE_NAMES = {
  "pump-fun": "Pump.fun", "pumpswap": "PumpSwap (graduated)", "raydium-launchlab": "Raydium LaunchLab",
  "meteora-dbc": "Meteora DBC", "letsbonk-fun": "LetsBonk.fun", "boop-fun": "Boop.fun",
  "moonit": "Moonit", "bags-fm": "Bags.fm",
};
const COLORS = ["#14f195", "#9945ff", "#ffb454", "#4cc9f0", "#ff6b6b", "#f72585", "#a3e635", "#facc15"];
const fmt$ = (n) => !Number.isFinite(n) ? "—" : n >= 1e6 ? "$" + (n / 1e6).toFixed(2) + "M" : n >= 1e3 ? "$" + (n / 1e3).toFixed(1) + "k" : "$" + Math.round(n);
const pct = (n) => (n * 100).toFixed(1) + "%";
// Pool/venue names come from the API (token names are attacker-controlled):
// escape before any innerHTML interpolation.
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const venueName = (v) => esc(VENUE_NAMES[v] || v);
const median = (xs) => { const v = xs.filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return 0; const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };

let SNAP = null, POOLS = [];

function ageDays(p, now) { return (now - Date.parse(p.created)) / 86400000; }
function bucketOf(age) { return BUCKETS.find((b) => age >= b.min && age < b.max); }

function stats(threshold) {
  const now = Date.parse(SNAP.collected_at);
  const venues = [...new Set(POOLS.map((p) => p.dex))];
  const byVenue = {};
  for (const v of venues) {
    const pools = POOLS.filter((p) => p.dex === v);
    byVenue[v] = { venue: v, total: pools.length, buckets: {} };
    for (const b of BUCKETS) {
      const inB = pools.filter((p) => bucketOf(ageDays(p, now))?.id === b.id);
      byVenue[v].buckets[b.id] = {
        n: inB.length,
        alive: inB.filter((p) => p.reserve >= threshold).length,
        share: inB.length ? inB.filter((p) => p.reserve >= threshold).length / inB.length : null,
        medReserve: median(inB.map((p) => p.reserve)),
        medVol: median(inB.map((p) => p.vol24)),
      };
    }
    const old = pools.filter((p) => ageDays(p, now) >= 30);
    byVenue[v].old = old.length;
    byVenue[v].oldAliveShare = old.length ? old.filter((p) => p.reserve >= threshold).length / old.length : null;
    byVenue[v].medReserve = median(pools.map((p) => p.reserve));
  }
  const all = {};
  for (const b of BUCKETS) {
    const inB = POOLS.filter((p) => bucketOf(ageDays(p, now))?.id === b.id);
    all[b.id] = { n: inB.length, share: inB.length ? inB.filter((p) => p.reserve >= threshold).length / inB.length : null, medReserve: median(inB.map((p) => p.reserve)) };
  }
  return { byVenue, all, now };
}

function render() {
  const threshold = Number(document.getElementById("threshold").value);
  const { byVenue, all, now } = stats(threshold);
  const venues = Object.values(byVenue).sort((a, b) =>
    ((b.old >= 20) - (a.old >= 20)) || ((b.oldAliveShare ?? -1) - (a.oldAliveShare ?? -1)));
  const totalOld = POOLS.filter((p) => ageDays(p, now) >= 30);
  const oldAlive = totalOld.filter((p) => p.reserve >= threshold).length;

  document.getElementById("snapshotPill").textContent =
    `Snapshot ${SNAP.collected_at.slice(0, 16).replace("T", " ")} UTC · ${POOLS.length.toLocaleString()} pools · ${venues.length} venues`;
  document.getElementById("lede").innerHTML =
    `We sampled <b>${POOLS.length.toLocaleString()} Solana launchpad pools</b> across ${venues.length} venues from CoinGecko onchain data and asked one question: at 1, 7 and 30 days old, how many still hold at least <b>${fmt$(threshold)}</b> of real liquidity? The answer is a half-life, not a launch party.`;

  const young = all.d1, week = all.d7, month = all.d30p;
  document.getElementById("cards").innerHTML = [
    [`${young.share !== null ? pct(young.share) : "—"}`, `of pools under 1 day old hold ≥ ${fmt$(threshold)} (n=${young.n})`],
    [`${week.share !== null ? pct(week.share) : "—"}`, `still hold it at 1–7 days (n=${week.n})`],
    [`${month.share !== null ? pct(month.share) : "—"}`, `still hold it at 30+ days (n=${month.n})`],
    [`${fmt$(month.medReserve)}`, `median reserve of a 30+ day pool, vs ${fmt$(young.medReserve)} under 1 day`],
  ].map(([big, lbl]) => `<div class="card"><div class="big">${big}</div><div class="lbl">${lbl}</div></div>`).join("");

  // Chart: grouped bars per bucket, one series per venue with enough data
  const chartVenues = venues.filter((v) => v.total >= 40);
  const W = 980, H = 340, padL = 46, padB = 34, padT = 14;
  const groupW = (W - padL - 10) / BUCKETS.length;
  const barW = Math.min(26, (groupW - 30) / Math.max(chartVenues.length, 1));
  let svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Survival share by age bucket and venue">`;
  for (let g = 0; g <= 4; g++) {
    const y = padT + (H - padT - padB) * (1 - g / 4);
    svg += `<line x1="${padL}" y1="${y}" x2="${W - 10}" y2="${y}" stroke="#22303f"/><text x="${padL - 8}" y="${y + 4}" fill="#93a5b5" font-size="12" text-anchor="end">${g * 25}%</text>`;
  }
  BUCKETS.forEach((b, bi) => {
    const gx = padL + bi * groupW + 15;
    chartVenues.forEach((v, vi) => {
      const s = v.buckets[b.id].share;
      if (s === null || v.buckets[b.id].n < 10) return; // tiny buckets are in the table, not the chart
      const h = (H - padT - padB) * s;
      const x = gx + vi * barW, y = H - padB - h;
      svg += `<rect x="${x}" y="${y}" width="${barW - 3}" height="${h}" rx="3" fill="${COLORS[venues.indexOf(v) % COLORS.length]}"><title>${venueName(v.venue)}, ${b.label}: ${pct(s)} of ${v.buckets[b.id].n} pools ≥ ${fmt$(threshold)}</title></rect>`;
    });
    svg += `<text x="${gx + groupW / 2 - 15}" y="${H - 10}" fill="#93a5b5" font-size="13" text-anchor="middle">${b.label}</text>`;
  });
  svg += "</svg>";
  document.getElementById("chart").innerHTML = svg;
  document.getElementById("legend").innerHTML = chartVenues.map((v) =>
    `<span><span class="dot" style="background:${COLORS[venues.indexOf(v) % COLORS.length]}"></span>${venueName(v.venue)} (n=${v.total})</span>`).join("");

  document.getElementById("scoreboard").innerHTML =
    `<tr><th>Venue</th><th>Pools sampled</th><th>&lt;1d alive</th><th>1–7d alive</th><th>7–30d alive</th><th>30+d alive</th><th>30+d n</th><th>Median reserve</th></tr>` +
    venues.map((v) => `<tr><td>${venueName(v.venue)}${v.old < 20 ? ' <span class="small">(small old sample)</span>' : ""}</td><td>${v.total}</td>` +
      BUCKETS.map((b) => `<td>${v.buckets[b.id].share === null ? "—" : pct(v.buckets[b.id].share)}</td>`).join("") +
      `<td>${v.old}</td><td>${fmt$(v.medReserve)}</td></tr>`).join("");

  const best = venues.find((v) => v.old >= 20), worst = [...venues].reverse().find((v) => v.old >= 20);
  const findings = [];
  if (young.share !== null && month.share !== null)
    findings.push([`Liquidity decays like a half-life.`, `Across all venues, ${pct(young.share)} of pools under a day old hold ≥ ${fmt$(threshold)}; by 30+ days it is ${pct(month.share)} — ${oldAlive} of ${totalOld.length} old pools. The median old pool holds ${fmt$(month.medReserve)}.`]);
  if (best && worst && best !== worst)
    findings.push([`Where you launch changes the odds.`, `${venueName(best.venue)} keeps ${pct(best.oldAliveShare)} of its 30+ day pools above ${fmt$(threshold)} (n=${best.old}); ${venueName(worst.venue)} keeps ${pct(worst.oldAliveShare)} (n=${worst.old}). Graduation venues inherit survivors, so read this as selection plus venue effect — the methodology says exactly how.`]);
  const knownOld = totalOld.filter((p) => Number.isFinite(p.reserve));
  const hollowShare = knownOld.length ? knownOld.filter((p) => p.reserve < 1000).length / knownOld.length : 0;
  if (knownOld.length) findings.push([`Most old pools are hollow, not dead.`, `${pct(hollowShare)} of 30+ day pools are still observable onchain yet hold under $1,000. They never formally die — they just stop mattering. Any "tokens launched" count that ignores reserve overstates the living market by roughly this share.`]);
  document.getElementById("findings").innerHTML = findings.map(([t, b]) => `<div class="finding"><b>${t}</b><div class="mut">${b}</div></div>`).join("");

  const oldPools = POOLS.filter((p) => ageDays(p, now) >= 30);
  const row = (p) => `<tr><td>${esc(p.name)}</td><td>${venueName(p.dex)}</td><td>${Math.floor(ageDays(p, now))}d</td><td>${fmt$(p.reserve)}</td><td>${fmt$(p.vol24)}</td></tr>`;
  const head = `<tr><th>Pool</th><th>Venue</th><th>Age</th><th>Reserve</th><th>Vol 24h</th></tr>`;
  document.getElementById("survivors").innerHTML = head + [...oldPools].filter((p) => Number.isFinite(p.reserve)).sort((a, b) => b.reserve - a.reserve).slice(0, 8).map(row).join("");
  document.getElementById("hollow").innerHTML = head + [...oldPools].filter((p) => Number.isFinite(p.reserve)).sort((a, b) => a.reserve - b.reserve).slice(0, 8).map(row).join("");

  document.getElementById("method").innerHTML = `
    <ul class="tight">
      <li><b>Sample:</b> ${POOLS.length.toLocaleString()} pools from ${venues.length} Solana launchpad venues, collected ${esc(SNAP.collected_at.slice(0, 16).replace("T", " "))} UTC via CoinGecko's GeckoTerminal onchain API (<code>/networks/solana/dexes/{dex}/pools</code>, pages 1–10 per venue, sorted by 24h volume).</li>
      <li><b>"Alive":</b> reserve ≥ the selected threshold (${fmt$(threshold)}). Reserve is the pool's USD liquidity reported by CoinGecko at snapshot time.</li>
      <li><b>Age:</b> snapshot time minus <code>pool_created_at</code>, bucketed &lt;1d / 1–7d / 7–30d / 30+d.</li>
      <li><b>Survivorship bias, stated plainly:</b> pools that vanished entirely are not observable, and volume-sorted sampling over-represents active pools. True cohort survival is therefore <i>lower</i> than these shares. What this study measures exactly is: among pools still observable at each age, how many hold real liquidity — an upper bound on survival.</li>
      <li><b>Graduation effect:</b> PumpSwap pools are Pump.fun graduates; their older buckets inherit pre-selected survivors. Venue comparisons mix selection with venue quality.</li>
      <li><b>Reproducible:</b> <code>node scripts/collect.mjs</code> rebuilds the snapshot; with a CoinGecko Analyst key in <code>.env</code> the same collector uses the Pro onchain API. No key is embedded in this page.</li>
    </ul>`;

  document.getElementById("ledger").innerHTML =
    `<tr><th>Fact</th><th>Source</th><th>When</th></tr>` +
    venues.map((v) => `<tr><td>${venueName(v.venue)}: ${v.total} pools, ages, reserves, volumes</td><td><code>api.geckoterminal.com/api/v2/networks/solana/dexes/${esc(v.venue)}/pools</code></td><td>${esc(SNAP.collected_at.slice(0, 10))}</td></tr>`).join("") +
    `<tr><td>Solana mainnet slot (liveness check)</td><td><code>api.mainnet-beta.solana.com getSlot</code></td><td>live</td></tr>`;

  window.__brief = buildBrief(threshold, venues, all, oldAlive, totalOld.length);
}

function buildBrief(threshold, venues, all, oldAlive, totalOld) {
  const lines = [
    `# HalfLife — Solana Launchpad Survival Study (brief)`,
    ``,
    `Snapshot ${SNAP.collected_at} · ${POOLS.length} pools · ${venues.length} venues · alive = reserve ≥ $${threshold.toLocaleString()}`,
    ``,
    `## Headline`,
    `- <1 day: ${all.d1.share !== null ? pct(all.d1.share) : "—"} alive (n=${all.d1.n})`,
    `- 1–7 days: ${all.d7.share !== null ? pct(all.d7.share) : "—"} alive (n=${all.d7.n})`,
    `- 7–30 days: ${all.d30.share !== null ? pct(all.d30.share) : "—"} alive (n=${all.d30.n})`,
    `- 30+ days: ${all.d30p.share !== null ? pct(all.d30p.share) : "—"} alive (${oldAlive}/${totalOld})`,
    ``,
    `## By venue (30+ day alive share)`,
    ...venues.map((v) => `- ${VENUE_NAMES[v.venue] || v.venue}: ${v.oldAliveShare === null ? "—" : pct(v.oldAliveShare)} (n=${v.old} old of ${v.total} sampled), median reserve ${fmt$(v.medReserve)}`),
    ``,
    `Method: CoinGecko GeckoTerminal onchain pools per launchpad DEX (volume-sorted pages 1–10). Observable-pool snapshot — true cohort survival is lower (survivorship bias). Data by CoinGecko API.`,
  ];
  return lines.join("\n");
}

async function slotCheck() {
  try {
    const r = await fetch("https://api.mainnet-beta.solana.com", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getSlot" }),
    });
    const j = await r.json();
    if (!Number.isFinite(j.result)) throw new Error("RPC error");
    document.getElementById("slotLine").textContent = `Solana mainnet slot check: live, slot ${j.result.toLocaleString()} at page load.`;
  } catch { document.getElementById("slotLine").textContent = "Solana mainnet slot check: RPC unreachable from this browser right now."; }
}

fetch("snapshot.json").then((r) => { if (!r.ok) throw new Error("snapshot.json HTTP " + r.status); return r.json(); }).then((snap) => {
  SNAP = snap;
  const snapNow = Date.parse(snap.collected_at);
  POOLS = (snap.pools || []).filter((p) => { const c = Date.parse(p.created); return Number.isFinite(c) && c <= snapNow; });
  render(); slotCheck();
  document.getElementById("threshold").addEventListener("change", render);
  document.getElementById("copyBrief").addEventListener("click", async () => {
    const msg = document.getElementById("copyMsg");
    try {
      await navigator.clipboard.writeText(window.__brief);
      msg.textContent = "copied";
    } catch {
      // Clipboard API unavailable/denied (insecure context, permissions):
      // fall back to a temporary textarea so the button still works.
      try {
        const ta = document.createElement("textarea");
        ta.value = window.__brief;
        ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        const ok = document.execCommand("copy");
        ta.remove();
        msg.textContent = ok ? "copied" : "copy failed — clipboard unavailable";
      } catch { msg.textContent = "copy failed — clipboard unavailable"; }
    }
  });
}).catch((e) => { document.getElementById("lede").textContent = "Snapshot failed to load: " + e.message; });
