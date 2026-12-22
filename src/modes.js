// The game's mode engines, as pure functions on plain records so every one is checkable by hand,
// the same way src/game.js handles Now or Never. Nothing here reaches for the network or the DOM.
//
// A record is scout.js's shape ({ minutes, stats }); value() turns a raw count into per 90 or a
// ratio. No tiers, no score out of anything: a guess is right or wrong, a metric is won or lost.
import { METRICS, STAT_KEYS, value } from "./scout.js";

// --- Mode 2: Guess the Side ---------------------------------------------------------------------

/**
 * Score a guess at a name-stripped chart. Right when the key matches; the era (peak/now) is returned
 * either way so the reveal can say "you called an era right even if you missed the exact side".
 */
export function scoreSideGuess(options, shownKey, guessKey) {
  const shown = options.find((o) => o.key === shownKey);
  const guess = options.find((o) => o.key === guessKey);
  if (!shown || !guess) throw new Error(`unknown side: ${!shown ? shownKey : guessKey}`);
  return { correct: shownKey === guessKey, eraRight: shown.era === guess.era, shown, guess };
}

// --- Mode 3: Build the Peak XI ------------------------------------------------------------------

/**
 * Score one shirt a user filled against the canonical peak pick for it, per 90 on the position's
 * profile metrics. `onScript` is true when the user chose the canonical player. `gains`/`losses`
 * are the metrics where the pick beats or trails the canonical one; `delta` is their per-90 gap.
 */
export function scorePick(pick, canonical, keys) {
  const onScript = pick.id === canonical.id;
  const gains = [];
  const losses = [];
  for (const key of keys) {
    const a = value(pick.rec, key);
    const b = value(canonical.rec, key);
    if (!Number.isFinite(a) || !Number.isFinite(b) || a === b) continue;
    const row = { key, label: METRICS[key].label, pick: a, canonical: b, delta: a - b, pct: !!METRICS[key].pct };
    (a > b ? gains : losses).push(row);
  }
  return { slot: pick.slot, onScript, pick, canonical, gains, losses };
}

/** The whole XI: how many shirts went on-script, and every per-90 gain and loss rolled up. */
export function scoreXI(picks, canonicals, profileFor) {
  const shirts = picks.map((p) => {
    const canonical = canonicals.find((c) => c.slot === p.slot);
    if (!canonical) throw new Error(`no canonical pick for ${p.slot}`);
    return scorePick(p, canonical, profileFor(p.group || canonical.group));
  });
  return {
    shirts,
    onScript: shirts.filter((s) => s.onScript).length,
    changed: shirts.filter((s) => !s.onScript).length,
    gains: shirts.flatMap((s) => s.gains),
    losses: shirts.flatMap((s) => s.losses),
  };
}

// --- Mode 4: The Verdict ------------------------------------------------------------------------

/** A team's per-90 value for a TEAM_METRICS key from its pooled totals over `minutes`. */
export function teamValue(totals, key) {
  const per90 = (n) => (totals.minutes > 0 ? (n * 90) / totals.minutes : NaN);
  switch (key) {
    case "goals90":
      return per90(totals.npGoals + (totals.penGoals || 0));
    case "npxg90":
      return per90(totals.npxg);
    case "shots90":
      return per90(totals.shots);
    case "pressures90":
      return per90(totals.pressures);
    case "finalThirdPassPct":
      return totals.finalThirdPasses ? totals.finalThirdPassesDone / totals.finalThirdPasses : NaN;
    default:
      return per90(totals[key]);
  }
}

/**
 * Tally the current side against its peak across the shared team metrics, each higher-is-better, into
 * a count of metrics won and a plain fan-voice line. `shirtGap` is the Now or Never headline (shirts
 * the current side takes) so the verdict can lead with the number the whole page turns on.
 */
export function verdict(nowTotals, peakTotals, metrics, { shirtGap = null, shirts = null } = {}) {
  const rows = metrics.map((m) => {
    const now = teamValue(nowTotals, m.key);
    const peak = teamValue(peakTotals, m.key);
    const lead = !Number.isFinite(now) || !Number.isFinite(peak) ? "na" : now > peak ? "now" : peak > now ? "peak" : "tie";
    return { ...m, now, peak, lead };
  });
  const decided = rows.filter((r) => r.lead !== "na");
  const nowWins = decided.filter((r) => r.lead === "now").length;
  const peakWins = decided.filter((r) => r.lead === "peak").length;
  let line;
  if (shirtGap !== null && shirts !== null) {
    const clears = shirtGap > shirts - shirtGap ? "clears the bar" : shirtGap === shirts - shirtGap ? "draws level" : "falls short";
    line = `The side you watch now ${clears} at ${shirtGap} of ${shirts} shirts, and wins ${nowWins} of ${decided.length} team numbers against the best-ever version.`;
  } else {
    line = `The side you watch now wins ${nowWins} of ${decided.length} team numbers against the best-ever version.`;
  }
  return { rows, nowWins, peakWins, ties: decided.length - nowWins - peakWins, line };
}

// Re-export so a test or caller can build blank totals the same way scout.js does.
export const TEAM_TOTAL_KEYS = [...STAT_KEYS, "penGoals", "finalThirdPasses", "finalThirdPassesDone"];
export const blankTeam = () => ({ minutes: 0, ...Object.fromEntries(TEAM_TOTAL_KEYS.map((k) => [k, 0])) });
