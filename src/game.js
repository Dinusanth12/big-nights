// "Now or Never": the current XI set against the greatest version of the club, shirt by shirt.
// Pure functions on the same record shape scout.js produces ({ minutes, stats }). build.mjs pairs
// a current player's pooled record with a peak-era one; these decide who wins each metric, each
// shirt, and the XI. Every METRICS value here is higher-is-better (per-90 goods or pass %), so a
// lead is just the larger number; a missing number (no minutes) sits a duel out rather than losing.
import { METRICS, PROFILE, value } from "./scout.js";

/** One metric head to head. `lead` is "now", "peak", "tie", or "na" when a side has no number. */
export function metricDuel(now, peak, key) {
  const a = value(now, key);
  const b = value(peak, key);
  const lead = !Number.isFinite(a) || !Number.isFinite(b) ? "na" : a > b ? "now" : b > a ? "peak" : "tie";
  return { key, label: METRICS[key].label, d: METRICS[key].d ?? (METRICS[key].pct ? 0 : 1), pct: !!METRICS[key].pct, now: a, peak: b, lead };
}

/**
 * One shirt: the two players across the position group's profile metrics. The shirt goes to
 * whoever leads more of them; ties on count are an honest tie, not a tiebreak we invent.
 */
export function shirtDuel({ slot, group, now, peak }) {
  const metrics = PROFILE[group].map((k) => metricDuel(now, peak, k)).filter((m) => m.lead !== "na");
  const nowWins = metrics.filter((m) => m.lead === "now").length;
  const peakWins = metrics.filter((m) => m.lead === "peak").length;
  const winner = nowWins > peakWins ? "now" : peakWins > nowWins ? "peak" : "tie";
  return { slot, group, metrics, nowWins, peakWins, winner };
}

/** The XI verdict: shirts the current side takes, out of the shirts that were decided. */
export function lineupVerdict(shirts) {
  const now = shirts.filter((s) => s.winner === "now").length;
  const peak = shirts.filter((s) => s.winner === "peak").length;
  return { shirts: shirts.length, now, peak, ties: shirts.length - now - peak };
}
