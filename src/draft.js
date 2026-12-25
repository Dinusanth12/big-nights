// The draft game, built on the scouting records: a pool of real players by position, each with a
// data-backed overall from his percentile on that position's per-90 metrics, plus the draft
// mechanics (candidates per slot, chemistry links, squad rating). Pure functions; build.mjs feeds
// the records in and the page ships the pool, so no StatsBomb data is touched in the browser.
import { PROFILE, eligibleGroups, mainGroup, value } from "./scout.js";

// Pitch slots per formation. x,y are percentages of the pitch (0,0 = our goal line, left corner;
// y grows up the pitch toward the opponent). group is the scouting group the slot drafts from.
const GK = { group: "gk", label: "GK", x: 50, y: 6 };
const fb = (label, x) => ({ group: "fb", label, x, y: 24 });
const cb = (label, x) => ({ group: "cb", label, x, y: 18 });
const cm = (label, x, y = 50) => ({ group: "cm", label, x, y });
const am = (label, x, y) => ({ group: "am", label, x, y });
const fw = (label, x, y = 90) => ({ group: "fw", label, x, y });

export const FORMATIONS = {
  "4-3-3": [
    GK,
    fb("LB", 14), cb("LCB", 36), cb("RCB", 64), fb("RB", 86),
    cm("LCM", 28, 46), cm("CM", 50, 40), cm("RCM", 72, 46),
    am("LW", 16, 82), fw("ST", 50), am("RW", 84, 82),
  ],
  "4-2-3-1": [
    GK,
    fb("LB", 14), cb("LCB", 36), cb("RCB", 64), fb("RB", 86),
    cm("LDM", 36, 38), cm("RDM", 64, 38),
    am("LAM", 20, 64), am("CAM", 50, 60), am("RAM", 80, 64),
    fw("ST", 50),
  ],
  "4-4-2": [
    GK,
    fb("LB", 14), cb("LCB", 36), cb("RCB", 64), fb("RB", 86),
    am("LM", 14, 54), cm("LCM", 38, 48), cm("RCM", 62, 48), am("RM", 86, 54),
    fw("LS", 38, 88), fw("RS", 62, 88),
  ],
};

export const DEFAULT_FORMATION = "4-3-3";

/** Deterministic PRNG (mulberry32) so a seed replays the same draft and tests are stable. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Fraction of peer values strictly below v (0..1); ties count as half so a median sits near 0.5.
function percentile(v, sorted) {
  if (!Number.isFinite(v) || !sorted.length) return 0.5;
  let below = 0;
  let equal = 0;
  for (const x of sorted) {
    if (x < v) below++;
    else if (x === v) equal++;
  }
  return (below + equal / 2) / sorted.length;
}

/**
 * One scouting record per player, keeping the tournament where he played the most minutes, grouped
 * by the position he mostly played. Only records with at least minMinutes are kept so a one-cameo
 * player does not top the charts on a fluke.
 */
export function poolRecords(records, { minMinutes = 450 } = {}) {
  const best = new Map();
  for (const r of records) {
    if (r.minutes < minMinutes) continue;
    const prev = best.get(r.id);
    if (!prev || r.minutes > prev.minutes) best.set(r.id, r);
  }
  return [...best.values()];
}

/**
 * The draft pool: for each position group, every eligible player with a 0-99 overall. The overall
 * is the player's mean percentile across that group's profile metrics, scaled so a dead-average
 * player sits near the middle. Everything is measured against the other players in the same group,
 * so it is a real ranking of this data, never an invented number.
 */
export function buildPool(records, opts = {}) {
  const recs = poolRecords(records, opts);
  const byGroup = { gk: [], cb: [], fb: [], cm: [], am: [], fw: [] };
  for (const r of recs) byGroup[mainGroup(r.byGroup)]?.push(r);

  const pool = { gk: [], cb: [], fb: [], cm: [], am: [], fw: [] };
  for (const [group, grp] of Object.entries(byGroup)) {
    const keys = PROFILE[group] || [];
    const sorted = {};
    for (const k of keys) sorted[k] = grp.map((r) => value(r, k)).filter(Number.isFinite).sort((a, b) => a - b);
    for (const r of grp) {
      const metrics = {};
      let sum = 0;
      for (const k of keys) {
        const v = value(r, k);
        metrics[k] = v;
        sum += percentile(v, sorted[k]);
      }
      const raw = keys.length ? sum / keys.length : 0.5;
      pool[group].push({
        id: r.id,
        name: r.name,
        team: r.team,
        tournament: r.tournament,
        group,
        pos: eligibleGroups(r.byGroup),
        minutes: Math.round(r.minutes),
        ovr: Math.max(50, Math.min(99, Math.round(50 + raw * 49))),
        metrics,
      });
    }
    pool[group].sort((a, b) => b.ovr - a.ovr);
  }
  return pool;
}

/**
 * n distinct players drawn from a list without repeating anyone already taken. Sampling is weighted
 * by overall (squared) so stars show up often enough to feel like a real draft, but anyone can appear.
 */
export function drawWeighted(list, n, rand, takenIds = new Set()) {
  const bag = list.filter((p) => !takenIds.has(p.id));
  const picks = [];
  while (picks.length < n && bag.length) {
    const weights = bag.map((p) => (p.ovr - 45) ** 2);
    const total = weights.reduce((a, b) => a + b, 0);
    let t = rand() * total;
    let i = 0;
    while (i < bag.length - 1 && (t -= weights[i]) > 0) i++;
    picks.push(bag[i]);
    bag.splice(i, 1);
  }
  return picks;
}

/** n candidates for a slot, drawn from one position group (used by the CPU draft). */
export function candidatesFor(pool, group, n, rand, takenIds = new Set()) {
  return drawWeighted(pool[group] || [], n, rand, takenIds);
}

/** The whole pool as one flat list, for the position-agnostic reveal draft. */
export function flatPool(pool) {
  return Object.values(pool).flat();
}

/** How much an overall is docked when a player lines up away from a position he covers. */
export const OOP_PENALTY = 6;

/** Can this player line up in a slot's position group? */
export function fit(player, slotGroup) {
  return (player?.pos || [player?.group]).includes(slotGroup);
}

/** A player's effective overall in a given slot: full in position, docked out of position. */
export function effectiveOvr(player, slotGroup) {
  return fit(player, slotGroup) ? player.ovr : Math.max(50, player.ovr - OOP_PENALTY);
}

/**
 * Chemistry links across a drafted XI. A pair of players links if they played for the same club or
 * appeared at the same tournament; chemistry is the share of possible pairs that link, 0-100.
 */
export function chemistry(xi) {
  const picked = xi.filter(Boolean);
  if (picked.length < 2) return { score: 0, links: 0 };
  let links = 0;
  for (let i = 0; i < picked.length; i++) {
    for (let j = i + 1; j < picked.length; j++) {
      const a = picked[i];
      const b = picked[j];
      if (a.team === b.team || a.tournament === b.tournament) links++;
    }
  }
  const pairs = (picked.length * (picked.length - 1)) / 2;
  return { score: Math.round((links / pairs) * 100), links };
}

/**
 * The squad's rating: the mean overall of the drafted players plus a small chemistry bonus (up to
 * +4 at full chemistry). Only counts filled slots, so a half-built squad still reads honestly.
 */
export function squadRating(xi) {
  const picked = xi.filter(Boolean);
  if (!picked.length) return { base: 0, chem: 0, rating: 0 };
  const base = picked.reduce((a, p) => a + p.ovr, 0) / picked.length;
  const chem = chemistry(xi).score;
  return { base: Math.round(base), chem, rating: Math.round(base + (chem / 100) * 4) };
}

/** The squad's score: the sum of every drafted player's overall, the running number as you draft. */
export function squadScore(xi) {
  return xi.filter(Boolean).reduce((a, p) => a + p.ovr, 0);
}

/**
 * A full CPU XI drafted from the same pool: for each slot it draws five candidates and keeps the
 * best, so the opponent is a real, varied side rather than a fixed number. Shares the rng so one
 * seed replays the same opponent.
 */
export function cpuDraft(pool, slots, rand) {
  const taken = new Set();
  return slots.map((slot) => {
    const cands = candidatesFor(pool, slot.group, 5, rand, taken);
    const pick = cands.sort((a, b) => b.ovr - a.ovr)[0] || null;
    if (pick) taken.add(pick.id);
    return pick;
  });
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** A Poisson draw (Knuth) off the shared rng, so a scoreline replays from its seed. */
function poisson(lambda, rand) {
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= rand();
  } while (p > L);
  return k - 1;
}

/**
 * The match: your side's rating against the CPU's, turned into a scoreline. The rating gap sets each
 * side's expected goals, so a stronger XI tends to win but an upset is always on. Deterministic from
 * the shared rng. Returns the goals, the result and the league points (win 3, draw 1, loss 0).
 */
export function simulateMatch(yourRating, cpuRating, rand) {
  const gap = yourRating - cpuRating;
  const you = poisson(clamp(1.25 + gap * 0.09, 0.25, 5), rand);
  const cpu = poisson(clamp(1.25 - gap * 0.09, 0.25, 5), rand);
  const result = you > cpu ? "win" : you < cpu ? "loss" : "draw";
  const points = result === "win" ? 3 : result === "draw" ? 1 : 0;
  return { you, cpu, result, points };
}
