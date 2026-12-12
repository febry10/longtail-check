# CoinGecko Long Tail — submission pack (Consumer Apps track)
Track: "Long Tail: Consumer Apps with Coingecko Data" (Superteam Earn).
Deadline: 2026-12-15 23:59 UTC (2026-12-16 06:59 WIB). Winners announced 2026-12-22.
Repo: (CREATE NEW PUBLIC REPO `febry10/longtail-check` from ~/workspace/coingecko-longtail-consumer and paste its URL here)
NOTE: no API key in the repo — public CoinGecko API, no key required.

## Field texts (copy-paste, one field at a time)

**Link to Your Submission:**
(REPO URL — fill after creating the GitHub repo)

**Public GitHub repository:**
(REPO URL — fill after creating the GitHub repo)

**Demo video, up to 3 minutes:**
(DEMO VIDEO LINK — fill after TTS/video is assembled from demo/script.txt and uploaded)

**Project name and one-line pitch:**
LongTail Check — a pre-swap token check for everyday Solana users: paste a token address, get a plain-language verdict before you swap.

**What role does CoinGecko API play in your project?**
CoinGecko is the entire data layer. The app and CLI call two public endpoints: GET /coins/solana/contract/{address} for name, price, market cap, 24h volume and the tickers list (venue, volume, bid/ask spread, stale flag, last traded), and GET /coins/solana/contract/{address}/market_chart?days=7 for the 7-day price range. Those five inputs — trading activity, size, 7-day swing, spread on the top 3 venues, and data freshness — produce the verdict (Safe to look closer / Proceed with caution / Walk away) and every plain-language line. No key is required; attribution "Data by CoinGecko" is on the app and in every CLI report.

**How does your project use Solana?**
Tokens are looked up by their Solana contract (mint) address — the app never accepts a ticker alone, because tickers are not unique on Solana and copycats exist. The data is a read-only view of Solana on-chain token activity as reflected in market data. Read-only: no wallet, no connection, no trading, no transactions.

**Team members' X handles:**
@NarutoU53719515

**Tweet Link:** (fill after posting the demo/announcement on X)

**Anything Else:**
Live runs verified 2026-12-12: BONK — price $0.0000019 (+2.62% 24h), $166.9M mcap, $9.1M vol24, 5.5% of supply changed hands, 7d swing 18.5%, top-venue spread up to 1.57% → Safe to look closer. WIF — 16.7% of supply changed hands → Safe to look closer. SOL (Wrapped SOL) — $57.88 (+1.91% 24h), $812.7M mcap, $171.9M vol24, 21.2% changed hands, 7d swing 12.2% → Safe to look closer. Tests 9/9 passing, zero dependencies, Node >= 18, fixture mode included. Honest limitation, stated in the app and README: mint/freeze authority and holder concentration are NOT covered — the public CoinGecko endpoints do not expose them, and the app never claims to check them. Descriptive only, not financial advice.

## Checklist
- [x] Web app (index.html, single file, no build, no library, no key) + CLI (src/check.mjs) + pure verdict rules (src/verdict.mjs) + 9 tests passing
- [x] Live runs verified: BONK, WIF, SOL (docs/live-run-*.txt)
- [x] Screenshots: verdict (snapshot render, labeled), start state, CLI
- [x] Demo voiceover script (demo/script.txt, ~70s)
- [ ] Create public GitHub repo `febry10/longtail-check`, push, paste URL above
- [ ] TTS + video from demo/script.txt (main agent), upload to YouTube (Unlisted), paste link above
- [ ] Submit on Superteam before 2026-12-15 23:59 UTC (user's Chrome, already logged in — same as Analytics track)
