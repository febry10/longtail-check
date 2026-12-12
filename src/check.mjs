// LongTail Check — CLI. Zero dependencies, Node >= 18.
//   node src/check.mjs <solana-contract-address>
//   node src/check.mjs --fixture            (uses fixtures/sample-token.json)
//   node src/check.mjs <address> --json     (machine-readable output)
// An optional CoinGecko demo key is honoured via COINGECKO_API_KEY
// (sent as the x-cg-demo-api-key header) but is never required or logged.

import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { assess, fmtUsd, fmtPct } from "./verdict.mjs";

const API = "https://api.coingecko.com/api/v3";
const HERE = dirname(fileURLToPath(import.meta.url));

function headers() {
  const h = { accept: "application/json" };
  const key = process.env.COINGECKO_API_KEY;
  if (key) h["x-cg-demo-api-key"] = key; // never printed anywhere
  return h;
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: headers() });
  if (res.status === 404) {
    throw new Error("NOT_FOUND: CoinGecko does not know this address. Check the contract address and try again.");
  }
  if (res.status === 429) {
    throw new Error("RATE_LIMITED: CoinGecko asked us to slow down (429). Wait a minute and try again.");
  }
  if (!res.ok) {
    throw new Error(`COINGECKO_ERROR: request failed with HTTP ${res.status}. Try again in a bit.`);
  }
  return res.json();
}

// Shape the raw CoinGecko response into the normalised token the verdict
// logic understands. Missing pieces stay null — the verdict says so plainly.
function normalise(contract, chart) {
  const md = contract.market_data ?? {};
  const tickers = Array.isArray(contract.tickers) ? contract.tickers : [];
  const prices = Array.isArray(chart?.prices)
    ? chart.prices.map((p) => p[1]).filter((v) => Number.isFinite(v))
    : [];
  return {
    address: contract.contract_address ?? null,
    name: contract.name ?? "Unknown token",
    symbol: (contract.symbol ?? "?").toUpperCase(),
    priceUsd: md.current_price?.usd ?? null,
    marketCapUsd: md.market_cap?.usd ?? null,
    volume24hUsd: md.total_volume?.usd ?? null,
    priceChange24hPct: md.price_change_percentage_24h ?? null,
    tickers: tickers.map((t) => ({
      market: t.market?.name ?? "Unknown venue",
      volumeUsd: t.converted_volume?.usd ?? null,
      spreadPct:
        typeof t.bid_ask_spread_percentage === "number" ? t.bid_ask_spread_percentage : null,
      isStale: t.is_stale === true,
      lastTradedAt: t.last_traded_at ?? null,
    })),
    prices7d: prices,
  };
}

async function loadFixture() {
  const raw = await readFile(join(HERE, "..", "fixtures", "sample-token.json"), "utf8");
  const data = JSON.parse(raw);
  return {
    address: data.address,
    name: data.name,
    symbol: data.symbol,
    priceUsd: data.priceUsd,
    marketCapUsd: data.marketCapUsd,
    volume24hUsd: data.volume24hUsd,
    priceChange24hPct: data.priceChange24hPct,
    tickers: data.tickers,
    prices7d: data.prices7d,
  };
}

async function checkLive(address) {
  const [contract, chart] = await Promise.all([
    fetchJson(`${API}/coins/solana/contract/${address}`),
    fetchJson(`${API}/coins/solana/contract/${address}/market_chart?vs_currency=usd&days=7`),
  ]);
  return normalise(contract, chart);
}

function fmtPrice(n) {
  if (n == null || !Number.isFinite(n)) return "unknown";
  if (n >= 1) return `$${n.toFixed(2)}`;
  if (n >= 0.01) return `$${n.toFixed(4)}`;
  return `$${n.toPrecision(2)}`; // tiny prices like BONK: $0.0000019
}

function printReport(token, result, mode) {
  const f = result.facts;
  const badge =
    result.level === "green" ? "🟢" : result.level === "amber" ? "🟡" : result.level === "red" ? "🔴" : "⚪";
  const lines = [];
  lines.push(`LongTail Check — ${token.name} (${token.symbol})  [${mode}]`);
  lines.push(`Address: ${token.address ?? "n/a"}`);
  lines.push("");
  lines.push(`${badge}  VERDICT: ${result.verdict}`);
  lines.push(`    ${result.summary}`);
  lines.push("");
  lines.push("In plain language:");
  for (const line of result.lines) lines.push(`  • ${line}`);
  lines.push("");
  lines.push("The numbers:");
  lines.push(`  Price: ${f.priceUsd != null ? fmtPrice(f.priceUsd) : "unknown"}${f.change24hPct != null ? `  (${f.change24hPct >= 0 ? "+" : ""}${f.change24hPct.toFixed(2)}% in 24h)` : ""}`);
  lines.push(`  Market cap (the whole token is worth): ${fmtUsd(f.marketCapUsd)}`);
  lines.push(`  Traded in the last 24h: ${fmtUsd(f.volume24hUsd)}`);
  lines.push(`  How much of it changed hands today: ${fmtPct(f.volumeRatio)} of the whole supply`);
  if (f.swing7d != null) {
    lines.push(`  7-day range: ${fmtPrice(f.low7d)} – ${fmtPrice(f.high7d)} (a ${fmtPct(f.swing7d)} swing)`);
  }
  if (f.maxSpreadPct != null) {
    lines.push(`  Gap between buy and sell prices (top venues): up to ${f.maxSpreadPct.toFixed(2)}%`);
  }
  if (f.topVenues.length > 0) {
    lines.push("  Biggest trading venues:");
    for (const v of f.topVenues) {
      lines.push(`    – ${v.market}: ${fmtUsd(v.volumeUsd)} traded${v.isStale ? " (stale prices!)" : ""}`);
    }
  }
  lines.push("");
  lines.push("What this check does NOT cover: who can mint more tokens, whether trading can be frozen,");
  lines.push("or how concentrated the holders are — the public CoinGecko endpoints do not expose that.");
  lines.push("This is a market-data description, not financial advice.");
  lines.push("Data by CoinGecko.");
  console.log(lines.join("\n"));
}

async function main() {
  const args = process.argv.slice(2);
  const wantJson = args.includes("--json");
  const fixture = args.includes("--fixture");
  const address = args.find((a) => !a.startsWith("--"));

  let token;
  let mode;
  if (fixture) {
    token = await loadFixture();
    mode = "fixture (sample data)";
  } else {
    if (!address) {
      console.error("Usage: node src/check.mjs <solana-contract-address> [--json]");
      console.error("   or: node src/check.mjs --fixture");
      console.error("Example: node src/check.mjs DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263");
      process.exit(2);
    }
    try {
      token = await checkLive(address);
    } catch (err) {
      console.error(`Could not check that token: ${err.message}`);
      process.exit(1);
    }
    mode = "live (CoinGecko public API)";
  }

  const result = assess(token);
  if (wantJson) {
    console.log(JSON.stringify({ token, result }, null, 2));
  } else {
    printReport(token, result, mode);
  }
}

main();
