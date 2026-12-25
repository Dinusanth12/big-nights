// Scouting files: a player's numbers per 90 minutes from StatsBomb events, set against every
// player in the same position group at the same tournaments. Pure functions; build.mjs feeds
// them one match at a time so no tournament's events sit in memory together.

export const TOURNAMENTS = [
  { comp: 43, season: 3, name: "World Cup 2018", short: "WC18" },
  { comp: 43, season: 106, name: "World Cup 2022", short: "WC22" },
  { comp: 55, season: 43, name: "Euro 2020", short: "Euro 20" },
  { comp: 55, season: 282, name: "Euro 2024", short: "Euro 24" },
  { comp: 223, season: 282, name: "Copa América 2024", short: "Copa 24" },
];
export const CLUB_SEASON = { comp: 9, season: 281, name: "Bundesliga 2023/24", short: "Bundesliga 23/24", team: "Bayer Leverkusen" };

// His squad (2026-12-20): "messi raphinha neymar yamal wirtz slobo nyomi isak vigal". Where a
// player sits on the board, and which tournaments in the free data hold him.
export const SQUAD = [
  { key: "isak", id: 8819, name: "Alexander Isak", short: "Isak", club: "Liverpool", slot: "ST", group: "fw", tournaments: ["Euro 2020"] },
  { key: "raphinha", id: 10595, name: "Raphinha", short: "Raphinha", club: "Barcelona", slot: "LW", group: "am", tournaments: ["World Cup 2022", "Copa América 2024"] },
  { key: "wirtz", id: 40724, name: "Florian Wirtz", short: "Wirtz", club: "Liverpool", slot: "AM", group: "am", tournaments: ["Euro 2024"], clubSeason: true },
  { key: "yamal", id: 316046, name: "Lamine Yamal", short: "Yamal", club: "Barcelona", slot: "RW", group: "am", tournaments: ["Euro 2024"] },
  { key: "szoboszlai", id: 21209, name: "Dominik Szoboszlai", short: "Szoboszlai", club: "Liverpool", slot: "CM", group: "cm", tournaments: ["Euro 2024"] },
  { key: "nyoni", id: null, name: "Trey Nyoni", short: "Nyoni", club: "Liverpool", slot: "CM2", group: "cm", tournaments: [] },
  { key: "vandijk", id: 3669, name: "Virgil van Dijk", short: "Van Dijk", club: "Liverpool", slot: "CB", group: "cb", tournaments: ["World Cup 2022", "Euro 2024"] },
  { key: "messi", id: 5503, name: "Lionel Messi", short: "Messi", club: "Barcelona", slot: "L1", group: "am", legend: true, tournaments: ["World Cup 2018", "World Cup 2022", "Copa América 2024"] },
  { key: "neymar", id: 4320, name: "Neymar", short: "Neymar", club: "Barcelona", slot: "L2", group: "am", legend: true, tournaments: ["World Cup 2018", "World Cup 2022"] },
];

export const GROUP_NAMES = { gk: "goalkeepers", cb: "centre-backs", fb: "full-backs", cm: "central midfielders", am: "wingers and attacking midfielders", fw: "strikers" };

/** StatsBomb position name to a group. */
export function positionGroup(pos = "") {
  if (pos === "Goalkeeper") return "gk";
  if (/Center Back/.test(pos)) return "cb";
  if (/Back$/.test(pos)) return "fb";
  if (/Defensive Midfield|Center Midfield/.test(pos)) return "cm";
  if (/Wing$|Attacking Midfield|^(Left|Right) Midfield$/.test(pos)) return "am";
  return "fw";
}

const clockMin = (s) => {
  if (!s) return null;
  const [m, sec] = s.split(":").map(Number);
  return m + sec / 60;
};

/** Minutes the match ran, from the last event before a shootout. */
export function matchEnd(events) {
  let end = 90;
  for (const e of events) if (e.period < 5) end = Math.max(end, e.minute + e.second / 60);
  return end;
}

/** player id -> { name, team, minutes, byGroup } from a lineup file's position spans. */
export function minutesFrom(lineup, end) {
  const out = new Map();
  for (const team of lineup || []) {
    for (const p of team.lineup || []) {
      for (const span of p.positions || []) {
        const from = clockMin(span.from) ?? 0;
        const to = clockMin(span.to) ?? end;
        const mins = Math.max(0, to - from);
        if (!mins) continue;
        const rec = out.get(p.player_id) || { name: p.player_nickname || p.player_name, team: team.team_name, minutes: 0, byGroup: {} };
        const g = positionGroup(span.position);
        rec.minutes += mins;
        rec.byGroup[g] = (rec.byGroup[g] || 0) + mins;
        out.set(p.player_id, rec);
      }
    }
  }
  return out;
}

const GOAL = [120, 40];
const dist = (p) => Math.hypot(GOAL[0] - p[0], GOAL[1] - p[1]);
/** Moves the ball at least a quarter of the way closer to goal, ending in the attacking half. */
export function progressive(from, to) {
  if (!from || !to || to[0] < 60) return false;
  return dist(to) <= 0.75 * dist(from) && dist(from) - dist(to) >= 5;
}
const inBox = (p) => p && p[0] >= 102 && p[1] >= 18 && p[1] <= 62;
const SET_PIECES = new Set(["Corner", "Free Kick", "Throw-in", "Goal Kick", "Kick Off"]);
const WON = new Set(["Won", "Success In Play", "Success Out", "Success"]);

export const STAT_KEYS = ["shots", "npShots", "npxg", "npGoals", "xa", "keyPasses", "passes", "passesDone", "progPasses", "progCarries", "dribbles", "boxReceipts", "pressures", "recoveries", "tackles", "interceptions", "clearances", "aerials"];

const blank = () => Object.fromEntries(STAT_KEYS.map((k) => [k, 0]));

/** player id -> raw counts for one match. */
export function matchStats(events) {
  const out = new Map();
  const get = (id) => {
    if (!out.has(id)) out.set(id, blank());
    return out.get(id);
  };
  const passer = new Map();
  for (const e of events) if (e.type?.name === "Pass" && e.player) passer.set(e.id, e.player.id);
  for (const e of events) {
    if (!e.player || e.period >= 5) continue;
    const s = get(e.player.id);
    const t = e.type?.name;
    if (t === "Shot") {
      const pen = e.shot?.type?.name === "Penalty";
      s.shots++;
      if (e.shot?.aerial_won) s.aerials++;
      if (!pen) {
        s.npShots++;
        s.npxg += e.shot?.statsbomb_xg || 0;
        if (e.shot?.outcome?.name === "Goal") s.npGoals++;
      }
      const kp = e.shot?.key_pass_id && passer.get(e.shot.key_pass_id);
      if (kp) get(kp).xa += e.shot.statsbomb_xg || 0;
    } else if (t === "Pass") {
      const p = e.pass || {};
      if (p.aerial_won) s.aerials++;
      if (SET_PIECES.has(p.type?.name)) continue;
      s.passes++;
      if (!p.outcome) {
        s.passesDone++;
        if (progressive(e.location, p.end_location)) s.progPasses++;
      }
      if (p.shot_assist || p.goal_assist) s.keyPasses++;
    } else if (t === "Carry") {
      if (progressive(e.location, e.carry?.end_location)) s.progCarries++;
    } else if (t === "Dribble") {
      if (e.dribble?.outcome?.name === "Complete") s.dribbles++;
    } else if (t === "Ball Receipt*") {
      if (!e.ball_receipt?.outcome && inBox(e.location)) s.boxReceipts++;
    } else if (t === "Pressure") {
      s.pressures++;
    } else if (t === "Ball Recovery") {
      if (!e.ball_recovery?.recovery_failure) s.recoveries++;
    } else if (t === "Duel") {
      if (e.duel?.type?.name === "Tackle" && WON.has(e.duel?.outcome?.name)) s.tackles++;
    } else if (t === "Interception") {
      if (WON.has(e.interception?.outcome?.name)) s.interceptions++;
    } else if (t === "Clearance") {
      s.clearances++;
      if (e.clearance?.aerial_won) s.aerials++;
    } else if (t === "Miscontrol" && e.miscontrol?.aerial_won) {
      s.aerials++;
    }
  }
  return out;
}

export function addInto(a, b) {
  for (const k of STAT_KEYS) a[k] += b[k] || 0;
  return a;
}

export const METRICS = {
  npGoals: { label: "Goals, no penalties", per90: true, d: 2 },
  npxg: { label: "Expected goals, no penalties", per90: true, d: 2 },
  npShots: { label: "Shots, no penalties", per90: true, d: 1 },
  xa: { label: "Expected assists (xG of shots he set up)", per90: true, d: 2 },
  keyPasses: { label: "Passes that led to a shot", per90: true, d: 1 },
  dribbles: { label: "Dribbles completed", per90: true, d: 1 },
  progCarries: { label: "Carries toward goal", per90: true, d: 1 },
  progPasses: { label: "Passes toward goal", per90: true, d: 1 },
  boxReceipts: { label: "Passes received in the box", per90: true, d: 1 },
  passPct: { label: "Pass completion, open play", pct: true },
  pressures: { label: "Pressures on the ball carrier", per90: true, d: 1 },
  recoveries: { label: "Ball recoveries", per90: true, d: 1 },
  tackles: { label: "Tackles won", per90: true, d: 1 },
  interceptions: { label: "Interceptions", per90: true, d: 1 },
  clearances: { label: "Clearances", per90: true, d: 1 },
  aerials: { label: "Aerial duels won", per90: true, d: 1 },
};

export const PROFILE = {
  fw: ["npGoals", "npxg", "npShots", "xa", "keyPasses", "dribbles", "boxReceipts", "pressures"],
  am: ["npGoals", "npxg", "xa", "keyPasses", "dribbles", "progCarries", "boxReceipts", "pressures"],
  cm: ["progPasses", "keyPasses", "xa", "progCarries", "passPct", "pressures", "recoveries", "dribbles"],
  cb: ["aerials", "clearances", "interceptions", "tackles", "recoveries", "progPasses", "passPct", "pressures"],
  fb: ["progPasses", "progCarries", "keyPasses", "xa", "tackles", "interceptions", "recoveries", "pressures"],
  gk: ["passPct", "progPasses"],
};

/** A metric's value for one record ({minutes, stats}). */
export function value(rec, key) {
  const m = METRICS[key];
  if (m.pct) return rec.stats.passes ? rec.stats.passesDone / rec.stats.passes : NaN;
  return rec.minutes > 0 ? (rec.stats[key] * 90) / rec.minutes : NaN;
}

/** The group a record played most minutes in. */
export function mainGroup(byGroup) {
  return Object.entries(byGroup).sort((a, b) => b[1] - a[1])[0]?.[0] || "fw";
}

/**
 * Every position group a player genuinely covered: his main group, plus any other group he played at
 * least minShare of his minutes in. This is what lets a player be drafted into more than one slot —
 * a full-back who filled in at centre-back shows both, a winger who played up top shows both.
 */
export function eligibleGroups(byGroup, { minShare = 0.2 } = {}) {
  const total = Object.values(byGroup).reduce((a, m) => a + m, 0) || 1;
  const set = new Set([mainGroup(byGroup)]);
  for (const [g, m] of Object.entries(byGroup)) if (m / total >= minShare) set.add(g);
  return [...set];
}

export function median(xs) {
  const v = xs.filter(Number.isFinite).sort((a, b) => a - b);
  if (!v.length) return NaN;
  const h = Math.floor(v.length / 2);
  return v.length % 2 ? v[h] : (v[h - 1] + v[h]) / 2;
}

/**
 * Peer records for a player's file: every (player, tournament) record from his tournaments whose
 * main group matches his, with at least minMinutes. His own records are returned separately.
 */
export function peersFor(fav, records, { minMinutes = 270 } = {}) {
  const mine = records.filter((r) => r.id === fav.id && fav.tournaments.includes(r.tournament));
  const peers = records.filter((r) => r.id !== fav.id && fav.tournaments.includes(r.tournament) && mainGroup(r.byGroup) === fav.group && r.minutes >= minMinutes);
  return { mine, peers };
}

/** Pools a player's records into one ({minutes, stats}). */
export function pooled(recs) {
  const stats = Object.fromEntries(STAT_KEYS.map((k) => [k, 0]));
  let minutes = 0;
  for (const r of recs) {
    minutes += r.minutes;
    addInto(stats, r.stats);
  }
  return { minutes, stats };
}
