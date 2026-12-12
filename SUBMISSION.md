# CoinGecko Long Tail — submission pack (Consumer Apps track)
Track: "Long Tail: Consumer Apps with Coingecko Data" (Superteam Earn).
Deadline: 2026-12-15 23:59 UTC (2026-12-16 06:59 WIB). Winners announced 2026-12-22.
Repo: https://github.com/febry10/longtail-check
NOTE: no API key in the repo — public CoinGecko API, no key required.

## Field texts (copy-paste, one field at a time)

**Link to Your Submission:**
https://github.com/febry10/longtail-check

**Public GitHub repository:**
https://github.com/febry10/longtail-check

**Demo video, up to 3 minutes:**
https://www.youtube.com/watch?v=IxJ8epWunJE

**Project name and one-line pitch:**
LongTail Check — a pre-swap token check for everyday Solana users: paste a token address, get a plain-language verdict before you swap.

**What role does CoinGecko API play in your project?**
CoinGecko is the entire data layer. The app and CLI call two public endpoints: GET /coins/solana/contract/{address} for name, price, market cap, 24h volume and the tickers list (venue, volume, bid/ask spread, stale flag, last traded), and GET /coins/solana/contract/{address}/market_chart?days=7 for the 7-day price range. Those five inputs — trading activity, size, 7-day swing, spread on the top 3 venues, and data freshness — produce the verdict (Safe to look closer / Proceed with caution / Walk away) and every plain-language line. No key is required; attribution "Data by CoinGecko" is on the app and in every CLI report.

**How does your project use Solana?**
Tokens are looked up by their Solana contract (mint) address — the app never accepts a ticker alone, because tickers are not unique on Solana and copycats exist. The data is a read-only view of Solana on-chain token activity as reflected in market data. Read-only: no wallet, no connection, no trading, no transactions.

**Team members' X handles:**
@NarutoU53719515

**Tweet Link:** https://x.com/NarutoU53719515/status/2131803092366807451 (posted 2026-12-13 00:2x WIB by Luxyva from @NarutoU53719515; filled into submission via Edit Submission, verified, toast 'Submission updated successfully')

**Anything Else:**
Live runs verified 2026-12-12: BONK — price $0.0000019 (+2.62% 24h), $166.9M mcap, $9.1M vol24, 5.5% of supply changed hands, 7d swing 18.5%, top-venue spread up to 1.57% → Safe to look closer. WIF — 16.7% of supply changed hands → Safe to look closer. SOL (Wrapped SOL) — $57.88 (+1.91% 24h), $812.7M mcap, $171.9M vol24, 21.2% changed hands, 7d swing 12.2% → Safe to look closer. Tests 9/9 passing, zero dependencies, Node >= 18, fixture mode included. Honest limitation, stated in the app and README: mint/freeze authority and holder concentration are NOT covered — the public CoinGecko endpoints do not expose them, and the app never claims to check them. Descriptive only, not financial advice.

## Checklist
- [x] Web app (index.html, single file, no build, no library, no key) + CLI (src/check.mjs) + pure verdict rules (src/verdict.mjs) + 9 tests passing
- [x] Live runs verified: BONK, WIF, SOL (docs/live-run-*.txt)
- [x] Screenshots: verdict (snapshot render, labeled), start state, CLI
- [x] Demo voiceover script (demo/script.txt, ~70s)
- [x] Public GitHub repo https://github.com/febry10/longtail-check created and pushed
- [x] TTS + 63s video built, uploaded to YouTube Unlisted https://www.youtube.com/watch?v=IxJ8epWunJE
- [x] SUBMITTED 2026-12-13 00:11 WIB via user's Chrome (logged in, no login prompt): 'Submission Received!' + toast 'Submission created successfully', button changed to 'Edit Submission', count 375 -> 376; values verified in Edit form. No confirmation number shown. Tweet Link now filled: https://x.com/NarutoU53719515/status/2131803092366807451.
