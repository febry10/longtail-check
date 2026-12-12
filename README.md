# 🔍 LongTail Check

**A pre-swap token check for everyday Solana users. Paste a token address, get a plain-language verdict.**

Built for the CoinGecko **"Long Tail: Consumer Apps with CoinGecko Data"** track on Superteam Earn. The lens: *could someone new to crypto use it without help?* So the answer is one of three plain sentences — **Safe to look closer / Proceed with caution / Walk away** — plus simple explanations of what the numbers mean. No jargon, no wallet, no sign-up, no trading.

This is a **consumer** project: it helps a person decide whether a token is worth reading more about *before* they swap. It is not a screener, not a ranker, and not a trading signal.

## What it checks

Five things, all from public CoinGecko market data:

1. **How much of it changed hands today** — 24h volume ÷ market cap, explained as "how much of the whole supply changed hands". Thin trading means it can be hard to sell.
2. **How big it is** — market cap. Tiny tokens can lose most of their value fast.
3. **How jumpy it has been** — the 7-day price range as a swing percentage.
4. **The gap between buy and sell prices** — the bid/ask spread on the three busiest venues. A wide gap is money lost the moment you trade.
5. **How fresh the data is** — whether the top venues report stale prices or trades older than a day.

The verdict rules (exact thresholds, also in `src/verdict.mjs`):

| Signal | Red | Amber | Green |
|---|---|---|---|
| Volume / market cap (24h) | below 0.5% | below 1% | 5% and up |
| Market cap | below $1M | below $10M | $100M and up |
| 7-day swing | above 100% | above 50% | 50% and under |
| Spread (top 3 venues) | above 2% | above 0.5% | 0.5% and under |
| Freshness | — | stale venue, or last trade over 24h ago | traded within the last day |

Verdict: **Walk away** if 2+ red flags, or market cap under $1M, or volume ratio under 0.5%. **Proceed with caution** if 1 red flag or 2+ amber flags. **Safe to look closer** otherwise. Not enough data → **Not enough data to judge**.

## Quick start

Zero dependencies. Node.js ≥ 18 for the CLI; any modern browser for the app.

```bash
# Web app — just open it (it fetches CoinGecko live in your browser):
open index.html

# CLI — same verdict as text:
node src/check.mjs DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263   # BONK
node src/check.mjs So11111111111111111111111111111111111111112   # SOL

# Fixture mode (labeled BONK-shaped sample, no network):
node src/check.mjs --fixture

# Tests:
node --test
```

Example buttons in the app: **BONK** (`DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263`), **WIF** (`EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm`), **SOL** (`So11111111111111111111111111111111111111112`). A **Sample** button renders the labeled fixture with no network.

## How CoinGecko API is used

Public API `https://api.coingecko.com/api/v3`, no key required. An optional demo-plan key is honoured via `COINGECKO_API_KEY` (see `.env.example`) but never required and never logged.

| Endpoint | Used for |
|---|---|
| `GET /coins/solana/contract/{address}` | Name, symbol, price, market cap, 24h volume, 24h change, and the tickers list (venue name, converted volume, bid/ask spread, stale flag, last traded) |
| `GET /coins/solana/contract/{address}/market_chart?vs_currency=usd&days=7` | 7-day price range and swing |

Attribution **"Data by CoinGecko"** appears on the app, in every CLI report, and in the screenshots.

## How Solana is used

- Tokens are looked up by their **Solana contract (mint) address** — the app never accepts a ticker alone, because tickers are not unique on Solana and copycats exist.
- The data is a read-only view of **Solana on-chain token activity as reflected in market data** (prices, volumes, venues).
- Read-only: no wallet, no connection, no trading, no transactions, no private keys.

## Honest limitations

- **No mint authority, freeze authority, or holder-concentration data.** The public CoinGecko endpoints do not expose them, and the on-chain endpoints (`/onchain/...`) require an API key this project does not use. The app says this plainly on the page and in every CLI report — it never claims to check them. A token can pass this check and still be risky for those reasons.
- **Top venues only for spread and freshness.** Spreads and staleness are judged on the three busiest venues by volume; a tiny venue's wild spread does not decide the verdict.
- **Market data only.** A calm, liquid token can still fall. This check describes the market; it is not financial advice and not a safety guarantee.
- **CoinGecko rate limits.** The public demo endpoint is rate-limited; if a run hits 429 the app and CLI say so in plain language and suggest waiting a minute.
- **Live numbers move.** Prices, volumes and verdicts are a snapshot of the moment you check.

## Live runs (2026-12-12, verified from this machine)

- **BONK** (`DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263`): price $0.0000019 (+2.62% 24h), market cap $166.9M, 24h volume $9.1M — **5.5% of supply changed hands**, 7d swing 18.5%, top-venue spread up to 1.57% → **Safe to look closer**. Full output: `docs/live-run-bonk.txt`.
- **WIF** (`EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm`): 16.7% of supply changed hands in 24h → **Safe to look closer**. Full output: `docs/live-run-wif.txt`.
- **SOL** (`So11111111111111111111111111111111111111112`, listed as Wrapped SOL): price $57.88 (+1.91% 24h), market cap $812.7M, 24h volume $171.9M — **21.2% of supply changed hands**, 7d swing 12.2%, spread up to 0.61% → **Safe to look closer**. Full output: `docs/live-run-sol.txt`.

## Demo video

`docs/demo.mp4` (63 seconds, English voiceover) — paste a token address, get a plain-language verdict. YouTube link: https://www.youtube.com/watch?v=IxJ8epWunJE (Unlisted, 63s, channel @FebriYudila3366).

## Screenshots

- `docs/screenshot-verdict.png` — the app showing the BONK verdict. **Snapshot render**: the VM's headless browser cannot reach api.coingecko.com directly (egress goes through an authenticated proxy the browser doesn't use), so the capture renders the labeled sample data via `?sample=1` and the page labels it "Snapshot — labeled sample data, not a live fetch". In a normal browser the same page fetches live and labels itself "Live check".
- `docs/screenshot-start.png` — the app's start state (input + example buttons).
- `docs/screenshot-cli.png` — the CLI verdict for BONK (fixture mode).
- `docs/live-check.html` — static snapshot of the app's verdict view for the sample run.

## Project layout

```
index.html                  consumer web app (single file, no build, no library)
src/verdict.mjs             pure verdict rules (testable, no network)
src/check.mjs               Node CLI (live + --fixture + --json)
test/verdict.test.mjs       node --test (9 tests)
fixtures/sample-token.json  labeled BONK-shaped sample data
docs/                       screenshots + live-run transcripts
demo/script.txt             60–75s demo voiceover script
```

## License

MIT — see [LICENSE](LICENSE).
