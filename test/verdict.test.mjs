// Tests for the LongTail Check verdict rules. Run: node --test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { assess, RULES } from "../src/verdict.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));

function baseToken(overrides = {}) {
  return {
    name: "Test Token",
    symbol: "TEST",
    priceUsd: 0.01,
    marketCapUsd: 200_000_000,
    volume24hUsd: 20_000_000, // 10% ratio — active
    priceChange24hPct: 1.5,
    tickers: [
      { market: "Binance", volumeUsd: 8_000_000, spreadPct: 0.05, isStale: false, lastTradedAt: new Date().toISOString() },
      { market: "OKX", volumeUsd: 5_000_000, spreadPct: 0.08, isStale: false, lastTradedAt: new Date().toISOString() },
    ],
    prices7d: [0.009, 0.0095, 0.01, 0.0105, 0.011, 0.0108, 0.01], // ~22% swing — calm
    ...overrides,
  };
}

test("healthy token is 'Safe to look closer' (green)", () => {
  const r = assess(baseToken());
  assert.equal(r.verdict, "Safe to look closer");
  assert.equal(r.level, "green");
});

test("tiny market cap (< $1M) is 'Walk away' even if everything else is fine", () => {
  const r = assess(baseToken({ marketCapUsd: 500_000, volume24hUsd: 100_000 }));
  assert.equal(r.verdict, "Walk away");
  assert.equal(r.level, "red");
  assert.ok(r.flags.some((f) => f.level === "red" && f.text.includes("Tiny")));
});

test("very thin trading (< 0.5% of supply in 24h) is 'Walk away'", () => {
  const r = assess(baseToken({ volume24hUsd: 400_000 })); // 0.2% of $200M
  assert.equal(r.verdict, "Walk away");
  assert.equal(r.level, "red");
});

test("wild 7-day swing (> 100%) pushes the verdict to caution or worse", () => {
  const r = assess(baseToken({ prices7d: [0.005, 0.02, 0.008, 0.015, 0.006, 0.019, 0.01] }));
  assert.ok(r.facts.swing7d > RULES.swing7d.redAbove);
  assert.notEqual(r.verdict, "Safe to look closer");
});

test("wide spread (> 2%) is a red flag", () => {
  const r = assess(
    baseToken({
      tickers: [
        { market: "Small DEX", volumeUsd: 8_000_000, spreadPct: 3.5, isStale: false, lastTradedAt: new Date().toISOString() },
      ],
    }),
  );
  assert.ok(r.flags.some((f) => f.level === "red" && f.text.includes("Wide gap")));
  assert.notEqual(r.verdict, "Safe to look closer");
});

test("two amber flags together mean 'Proceed with caution'", () => {
  const r = assess(
    baseToken({
      marketCapUsd: 5_000_000, // small — amber
      volume24hUsd: 250_000, // 5% ratio — green, so only one amber from mcap...
      prices7d: [0.005, 0.009, 0.006, 0.010, 0.007, 0.0095, 0.01], // ~100% swing — amber
    }),
  );
  assert.equal(r.verdict, "Proceed with caution");
  assert.equal(r.level, "amber");
});

test("fixture (BONK-shaped sample) assesses to 'Safe to look closer'", async () => {
  const raw = await readFile(join(HERE, "..", "fixtures", "sample-token.json"), "utf8");
  const data = JSON.parse(raw);
  const r = assess({
    name: data.name,
    symbol: data.symbol,
    priceUsd: data.priceUsd,
    marketCapUsd: data.marketCapUsd,
    volume24hUsd: data.volume24hUsd,
    priceChange24hPct: data.priceChange24hPct,
    tickers: data.tickers,
    prices7d: data.prices7d,
  });
  assert.equal(r.verdict, "Safe to look closer");
  assert.equal(r.level, "green");
  // ~6.5% of supply changed hands; $167M mcap; ~15% weekly swing.
  assert.ok(r.facts.volumeRatio > 0.05 && r.facts.volumeRatio < 0.1);
  assert.equal(r.facts.topVenues[0].market, "Binance");
});

test("token with no price and no venues is 'Not enough data to judge'", () => {
  const r = assess({ name: "Ghost", symbol: "GHOST", priceUsd: null, marketCapUsd: null, volume24hUsd: null, tickers: [], prices7d: [] });
  assert.equal(r.verdict, "Not enough data to judge");
  assert.equal(r.level, "unknown");
});

test("stale venue data is flagged amber, not hidden", () => {
  const r = assess(
    baseToken({
      tickers: [
        { market: "Binance", volumeUsd: 8_000_000, spreadPct: 0.05, isStale: true, lastTradedAt: new Date(Date.now() - 48 * 3600_000).toISOString() },
      ],
    }),
  );
  assert.ok(r.flags.some((f) => f.level === "amber" && f.text.toLowerCase().includes("stale")));
});
