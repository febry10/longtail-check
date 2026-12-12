// LongTail Check — pure verdict logic (no network, no Node-only APIs).
// Input: a normalised token object (see fixtures/sample-token.json).
// Output: { verdict, level, flags, lines, facts }.
//
// The lens: "could someone new to crypto use it without help?"
// Verdicts are plain-language, descriptive, and never financial advice.

export const LEVELS = {
  GREEN: "green",
  AMBER: "amber",
  RED: "red",
  UNKNOWN: "unknown",
};

export const VERDICTS = {
  SAFE: "Safe to look closer",
  CAUTION: "Proceed with caution",
  WALK: "Walk away",
  UNKNOWN: "Not enough data to judge",
};

// Thresholds (documented, so a judge can follow the reasoning).
export const RULES = {
  // How much of the token changed hands in the last 24h (volume / market cap).
  volumeRatio: { redBelow: 0.005, amberBelow: 0.01, greenAt: 0.05 },
  // Market cap size in USD.
  mcap: { redBelow: 1_000_000, amberBelow: 10_000_000, strongAt: 100_000_000 },
  // 7-day price swing: (high - low) / low.
  swing7d: { amberAbove: 0.5, redAbove: 1.0 },
  // Best bid/ask spread on the top venues, in percent.
  spread: { amberAbove: 0.5, redAbove: 2.0 },
  // Data is "stale" if the freshest top-venue trade is older than this (hours).
  staleHours: 24,
};

function fmtUsd(n) {
  if (n == null || !Number.isFinite(n)) return "unknown";
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(1)}K`;
  return `$${n.toFixed(2)}`;
}

function fmtPct(ratio) {
  if (ratio == null || !Number.isFinite(ratio)) return "unknown";
  return `${(ratio * 100).toFixed(1)}%`;
}

function topTickers(token, n = 3) {
  const list = Array.isArray(token.tickers) ? token.tickers.slice() : [];
  return list
    .filter((t) => t && Number.isFinite(t.volumeUsd))
    .sort((a, b) => b.volumeUsd - a.volumeUsd)
    .slice(0, n);
}

function swing7d(token) {
  const prices = Array.isArray(token.prices7d) ? token.prices7d : [];
  if (prices.length < 2) return null;
  let low = Infinity;
  let high = -Infinity;
  for (const p of prices) {
    if (!Number.isFinite(p)) continue;
    if (p < low) low = p;
    if (p > high) high = p;
  }
  if (!Number.isFinite(low) || low <= 0) return null;
  return { low, high, swing: (high - low) / low };
}

function freshestTradeHours(token) {
  const tickers = topTickers(token, 3);
  let newest = null;
  for (const t of tickers) {
    if (!t || !t.lastTradedAt) continue;
    const d = new Date(t.lastTradedAt).getTime();
    if (Number.isFinite(d) && (newest === null || d > newest)) newest = d;
  }
  if (newest === null) return null;
  return (Date.now() - newest) / 3_600_000;
}

function maxSpread(token) {
  // Only the three busiest venues count: a tiny venue's huge spread is not
  // what an ordinary user would pay, and one illiquid listing would otherwise
  // dominate the verdict.
  const tickers = topTickers(token, 3);
  let max = null;
  for (const t of tickers) {
    if (t && Number.isFinite(t.spreadPct)) {
      if (max === null || t.spreadPct > max) max = t.spreadPct;
    }
  }
  return max;
}

function anyStaleTicker(token) {
  const tickers = topTickers(token, 3);
  return tickers.some((t) => t && t.isStale === true);
}

/**
 * Assess a normalised token and return the verdict.
 * token = {
 *   name, symbol, priceUsd, marketCapUsd, volume24hUsd,
 *   priceChange24hPct, tickers: [{market, volumeUsd, spreadPct, isStale, lastTradedAt}],
 *   prices7d: [number, ...]
 * }
 */
export function assess(token) {
  const flags = []; // { level: 'red'|'amber'|'green', text }
  const lines = [];
  const facts = {};

  const mcap = token.marketCapUsd;
  const vol = token.volume24hUsd;
  const ratio = mcap && mcap > 0 && Number.isFinite(vol) ? vol / mcap : null;
  const swing = swing7d(token);
  const spread = maxSpread(token);
  const staleHours = freshestTradeHours(token);
  const staleFlag = anyStaleTicker(token);

  facts.priceUsd = token.priceUsd ?? null;
  facts.marketCapUsd = mcap ?? null;
  facts.volume24hUsd = vol ?? null;
  facts.volumeRatio = ratio;
  facts.change24hPct = token.priceChange24hPct ?? null;
  facts.swing7d = swing ? swing.swing : null;
  facts.low7d = swing ? swing.low : null;
  facts.high7d = swing ? swing.high : null;
  facts.maxSpreadPct = spread;
  facts.freshestTradeHoursAgo = staleHours;
  facts.topVenues = topTickers(token, 3).map((t) => ({
    market: t.market,
    volumeUsd: t.volumeUsd,
    spreadPct: t.spreadPct ?? null,
    isStale: !!t.isStale,
  }));

  // --- Rule 1: how much of it changed hands today (volume / market cap) ---
  if (ratio === null) {
    flags.push({ level: "amber", text: "We could not see how much of it traded today." });
    lines.push("Trading activity is unknown — treat that as a warning sign on its own.");
  } else if (ratio < RULES.volumeRatio.redBelow) {
    flags.push({ level: "red", text: `Very little trading: only ${fmtPct(ratio)} of all of it changed hands in the last day.` });
    lines.push(`Only ${fmtPct(ratio)} of the whole supply changed hands in the last 24 hours. That is very thin trading — it can be hard to sell without moving the price.`);
  } else if (ratio < RULES.volumeRatio.amberBelow) {
    flags.push({ level: "amber", text: `Quiet trading: ${fmtPct(ratio)} of it changed hands in the last day.` });
    lines.push(`${fmtPct(ratio)} of the whole supply changed hands in the last 24 hours. That is quiet — selling a larger amount could be slow or costly.`);
  } else if (ratio >= RULES.volumeRatio.greenAt) {
    flags.push({ level: "green", text: `Active trading: ${fmtPct(ratio)} of it changed hands in the last day.` });
    lines.push(`${fmtPct(ratio)} of the whole supply changed hands in the last 24 hours. People are actively buying and selling it.`);
  } else {
    flags.push({ level: "green", text: `Some trading: ${fmtPct(ratio)} of it changed hands in the last day.` });
    lines.push(`${fmtPct(ratio)} of the whole supply changed hands in the last 24 hours — a normal amount of activity.`);
  }

  // --- Rule 2: market-cap size ---
  if (mcap == null || !Number.isFinite(mcap)) {
    flags.push({ level: "amber", text: "Market size is unknown." });
    lines.push("We could not see how big this token is. Unknown size means unknown risk.");
  } else if (mcap < RULES.mcap.redBelow) {
    flags.push({ level: "red", text: `Tiny: the whole token is worth about ${fmtUsd(mcap)}.` });
    lines.push(`The whole token is worth about ${fmtUsd(mcap)}. Very small tokens can lose most of their value fast, and a single big seller can crash the price.`);
  } else if (mcap < RULES.mcap.amberBelow) {
    flags.push({ level: "amber", text: `Small: the whole token is worth about ${fmtUsd(mcap)}.` });
    lines.push(`The whole token is worth about ${fmtUsd(mcap)}. That is small — prices here can move a lot on little news.`);
  } else if (mcap >= RULES.mcap.strongAt) {
    flags.push({ level: "green", text: `Large: the whole token is worth about ${fmtUsd(mcap)}.` });
    lines.push(`The whole token is worth about ${fmtUsd(mcap)} — a large token, which usually means many holders and steadier trading.`);
  } else {
    flags.push({ level: "green", text: `Mid-sized: the whole token is worth about ${fmtUsd(mcap)}.` });
    lines.push(`The whole token is worth about ${fmtUsd(mcap)} — big enough that it is not a tiny experiment.`);
  }

  // --- Rule 3: 7-day price swing ---
  if (swing === null) {
    flags.push({ level: "amber", text: "No 7-day price history to judge how jumpy it is." });
    lines.push("We could not see the last 7 days of prices, so we cannot tell how jumpy it has been.");
  } else if (swing.swing > RULES.swing7d.redAbove) {
    flags.push({ level: "red", text: `Wild week: price swung ${fmtPct(swing.swing)} between its low and high.` });
    lines.push(`In the last 7 days the price swung ${fmtPct(swing.swing)} from its lowest to its highest point. That is a wild ride — it can double or halve in days.`);
  } else if (swing.swing > RULES.swing7d.amberAbove) {
    flags.push({ level: "amber", text: `Bumpy week: price swung ${fmtPct(swing.swing)} between its low and high.` });
    lines.push(`In the last 7 days the price swung ${fmtPct(swing.swing)} from its lowest to its highest point. Expect big ups and downs.`);
  } else {
    flags.push({ level: "green", text: `Calm week: price moved within ${fmtPct(swing.swing)} between its low and high.` });
    lines.push(`In the last 7 days the price stayed within a ${fmtPct(swing.swing)} band from low to high. Relatively calm for crypto.`);
  }

  // --- Rule 4: bid/ask spread on the top venues ---
  if (spread === null) {
    flags.push({ level: "amber", text: "No spread data from the trading venues." });
    lines.push("We could not see the gap between buy and sell prices, so the true cost of trading is unclear.");
  } else if (spread > RULES.spread.redAbove) {
    flags.push({ level: "red", text: `Wide gap between buy and sell prices: up to ${spread.toFixed(2)}%.` });
    lines.push(`On the busiest venues the gap between the buy price and the sell price reaches ${spread.toFixed(2)}%. You lose that much the moment you trade.`);
  } else if (spread > RULES.spread.amberAbove) {
    flags.push({ level: "amber", text: `Noticeable gap between buy and sell prices: up to ${spread.toFixed(2)}%.` });
    lines.push(`On the busiest venues the gap between the buy price and the sell price reaches ${spread.toFixed(2)}% — a real cost every time you trade.`);
  } else {
    flags.push({ level: "green", text: `Tight gap between buy and sell prices: up to ${spread.toFixed(2)}%.` });
    lines.push(`The gap between buy and sell prices is small (up to ${spread.toFixed(2)}%), so trading it does not cost much extra.`);
  }

  // --- Rule 5: data freshness ---
  if (staleFlag) {
    flags.push({ level: "amber", text: "At least one top venue reports stale prices." });
    lines.push("One of the busiest trading places is showing old prices. The numbers above may lag behind reality.");
  } else if (staleHours !== null && staleHours > RULES.staleHours) {
    flags.push({ level: "amber", text: `Last trade on the top venues was ${Math.round(staleHours)} hours ago.` });
    lines.push(`The most recent trade we can see is ${Math.round(staleHours)} hours old. The market may have moved since.`);
  } else if (staleHours !== null) {
    flags.push({ level: "green", text: "Prices are fresh — traded within the last day." });
    lines.push("The numbers come from trades in the last day, so they are fresh.");
  }

  // --- Combine flags into a verdict ---
  const reds = flags.filter((f) => f.level === "red").length;
  const ambers = flags.filter((f) => f.level === "amber").length;
  const hasPrice = Number.isFinite(token.priceUsd) && Number.isFinite(mcap);

  let verdict;
  let level;
  if (!hasPrice && facts.topVenues.length === 0) {
    verdict = VERDICTS.UNKNOWN;
    level = LEVELS.UNKNOWN;
  } else if (reds >= 2 || (mcap != null && mcap < RULES.mcap.redBelow) || (ratio !== null && ratio < RULES.volumeRatio.redBelow)) {
    verdict = VERDICTS.WALK;
    level = LEVELS.RED;
  } else if (reds === 1 || ambers >= 2) {
    verdict = VERDICTS.CAUTION;
    level = LEVELS.AMBER;
  } else {
    verdict = VERDICTS.SAFE;
    level = LEVELS.GREEN;
  }

  const summary =
    level === LEVELS.GREEN
      ? "Nothing here screams danger. It still pays to read more before putting any money in — this check only looks at market data."
      : level === LEVELS.AMBER
        ? "There are real reasons to slow down. If you go ahead, start small, and only with money you can afford to lose."
        : level === LEVELS.RED
          ? "Several warning signs stack up. For someone new to crypto, the safest move is to skip this one."
          : "We do not have enough market data to judge this token. Do not buy what you cannot check.";

  return { verdict, level, summary, flags, lines, facts };
}

export { fmtUsd, fmtPct };
