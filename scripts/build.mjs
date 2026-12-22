// Builds the site into dist/: reads StatsBomb data through the cache, keeps only the charts.
//   node scripts/build.mjs [--cache .cache/statsbomb] [--out dist]
import { copyFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { LOGO_FILE, cached, loadAll, pool } from "./fetch.mjs";
import { clubMatches, finalSummary, nicknames, passNetwork, playerSeasons, shotsOf, teamMatchTotals } from "../src/stats.js";
import { CLUB_SEASON, SQUAD, STAT_KEYS, addInto, mainGroup, matchEnd, matchStats, minutesFrom, pooled, TOURNAMENTS } from "../src/scout.js";
import { PROFILE } from "../src/scout.js";
import { lineupVerdict, shirtDuel } from "../src/game.js";
import { CURRENT_LABEL, GAME, PEAK_SEASONS, SIDE_OPTIONS, TEAM_METRICS } from "../src/peaks.js";
import { blankTeam, scorePick, verdict } from "../src/modes.js";
import { renderPage } from "../src/page.js";

export const MESSI = 5503;
const CLUBS = ["Liverpool", "Barcelona"];

export function summarise(d) {
  const finals = d.finals.map((m) => {
    const club = [m.home_team.home_team_name, m.away_team.away_team_name].find((t) => CLUBS.includes(t));
    return finalSummary(m, d.events.get(m.match_id), d.lineups.get(m.match_id), club);
  });
  for (const f of finals) {
    const m = d.finals.find((x) => x.match_id === f.id);
    if (f.score[f.home] !== m.home_score || f.score[f.away] !== m.away_score) {
      throw new Error(`${f.date}: events give ${f.score[f.home]}-${f.score[f.away]}, the match record says ${m.home_score}-${m.away_score}`);
    }
  }
  return {
    finals,
    messi: playerSeasons(d.seasons, d.events, MESSI),
    lfc: clubMatches(d.pl, d.events, "Liverpool"),
  };
}

/**
 * Every player's minutes and counts at the scouting tournaments, one match at a time so no
 * tournament's events are held in memory together, plus every shot his favourites took there.
 */
export async function scoutAll(cache, { log = () => {} } = {}) {
  const records = new Map();
  const shots = new Map();
  const favIds = new Set(SQUAD.filter((p) => p.id).map((p) => p.id));
  for (const t of [...TOURNAMENTS, CLUB_SEASON]) {
    const matches = await cached(cache, `matches/${t.comp}/${t.season}.json`);
    await pool(matches, 4, async (m) => {
      const events = await cached(cache, `events/${m.match_id}.json`);
      const lineup = await cached(cache, `lineups/${m.match_id}.json`);
      const mins = minutesFrom(lineup, matchEnd(events));
      const stats = matchStats(events);
      for (const [id, x] of mins) {
        const key = `${id}|${t.name}`;
        const rec = records.get(key) || { id, tournament: t.name, name: x.name, team: x.team, minutes: 0, matches: 0, byGroup: {}, stats: Object.fromEntries(STAT_KEYS.map((k) => [k, 0])) };
        rec.minutes += x.minutes;
        rec.matches += 1;
        for (const [g, v] of Object.entries(x.byGroup)) rec.byGroup[g] = (rec.byGroup[g] || 0) + v;
        if (stats.has(id)) addInto(rec.stats, stats.get(id));
        records.set(key, rec);
      }
      const home = m.home_team.home_team_name;
      const away = m.away_team.away_team_name;
      for (const s of shotsOf(events, new Map())) {
        if (!favIds.has(s.playerId)) continue;
        if (!shots.has(s.playerId)) shots.set(s.playerId, []);
        shots.get(s.playerId).push({ ...s, date: m.match_date, opponent: s.team === home ? away : home, tournament: t.name, stage: m.competition_stage?.name || "" });
      }
    });
    log(`  scouted ${t.name}: ${matches.length} matches`);
  }
  return { records: [...records.values()], shots, club: CLUB_SEASON };
}

const blankStats = () => Object.fromEntries(STAT_KEYS.map((k) => [k, 0]));

/**
 * Scouts one side's season from a set of matches: a per-player record ({minutes, matches, byGroup,
 * stats}) for everyone who wore the shirt, the side's pooled team totals for The Verdict, and the
 * single richest match (the team's most shots) kept whole so Guess the Side has a real pass network
 * and shot map to strip the names off. `team` is the one side we keep; opponents are dropped.
 */
async function scoutSide(cache, matches, team, { log = () => {} } = {}) {
  const records = new Map();
  const totals = blankTeam();
  let best = null;
  await pool(matches, 4, async (m) => {
    const events = await cached(cache, `events/${m.match_id}.json`);
    const lineup = await cached(cache, `lineups/${m.match_id}.json`);
    const mins = minutesFrom(lineup, matchEnd(events));
    const stats = matchStats(events);
    for (const [id, x] of mins) {
      if (x.team !== team) continue;
      const rec = records.get(id) || { id, name: x.name, team, minutes: 0, matches: 0, byGroup: {}, stats: blankStats() };
      rec.minutes += x.minutes;
      rec.matches += 1;
      for (const [g, v] of Object.entries(x.byGroup)) rec.byGroup[g] = (rec.byGroup[g] || 0) + v;
      if (stats.has(id)) addInto(rec.stats, stats.get(id));
      records.set(id, rec);
    }
    const mt = teamMatchTotals(events, team);
    totals.minutes += matchEnd(events);
    for (const k of Object.keys(mt)) totals[k] += mt[k];
    if (!best || mt.shots > best.shots) best = { match: m, events, lineup, shots: mt.shots };
  });
  log(`  scouted ${team}: ${matches.length} matches, ${records.size} players`);
  return { records, totals, best };
}

/**
 * A chart-ready "side" for Guess the Side, name-stripped so the chart alone has to give it away.
 * The pass network keeps jersey numbers (they are on the shirts, not a giveaway of the era); player
 * names are dropped from the network nodes and shot tooltips, and the club/opponent are blanked so
 * the title and axis labels read "this team" / "the other side" instead of naming either one.
 */
function sideCharts(best, team) {
  const noNames = new Map();
  return {
    network: { ...passNetwork(best.events, team, noNames), team: "This team" },
    shots: shotsOf(best.events, noNames).map((s) => ({ ...s, player: "" })),
    club: team,
    opponent: "the other side",
    date: best.match.match_date,
  };
}

/** Pools the peak-era records for a shirt's player ids into one {minutes, stats}. */
function pooledIds(records, ids) {
  const recs = ids.map((id) => records.get(id)).filter(Boolean);
  return recs.length ? pooled(recs) : null;
}

/**
 * The whole game for one club: the Now or Never shirts (each a current record against its peak
 * record), the team totals for The Verdict, and the Guess the Side charts. Current-player records
 * come from the squad scout (tournaments); where the free data has no current player for a shirt,
 * the current club season fills it.
 */
async function buildGame(cache, club, squadRecords, { log = () => {} } = {}) {
  const g = GAME[club];
  const now = PEAK_SEASONS[g.nowSeason];
  const nowMatches = (await cached(cache, `matches/${now.comp}/${now.season}.json`)).filter((m) => [m.home_team.home_team_name, m.away_team.away_team_name].includes(club));
  const nowSide = await scoutSide(cache, nowMatches, club, { log });

  // The peak side: a full league season (Barcelona) or the two finals (Liverpool).
  const peakSeasonSides = new Map();
  if (g.source === "league") {
    const needed = [...new Set(g.shirts.map((s) => s.peakSeason))];
    for (const key of needed) {
      const ps = PEAK_SEASONS[key];
      const ms = (await cached(cache, `matches/${ps.comp}/${ps.season}.json`)).filter((m) => [m.home_team.home_team_name, m.away_team.away_team_name].includes(club));
      peakSeasonSides.set(key, await scoutSide(cache, ms, club, { log }));
    }
  }
  let peakTotals = blankTeam();
  let peakRecords = new Map();
  let peakBest = null;
  if (g.source === "finals") {
    const finalMs = [];
    for (const dir of await finalDirsFor(cache, g.finals)) finalMs.push(...dir);
    const side = await scoutSide(cache, finalMs, club, { log });
    peakRecords = side.records;
    peakTotals = side.totals;
    peakBest = side.best;
  } else {
    // Pool the Barcelona eras into one peak record book and team total.
    for (const side of peakSeasonSides.values()) {
      for (const [id, rec] of side.records) {
        const have = peakRecords.get(id);
        if (!have) peakRecords.set(id, { ...rec, stats: { ...rec.stats }, byGroup: { ...rec.byGroup } });
        else {
          have.minutes += rec.minutes;
          have.matches += rec.matches;
          addInto(have.stats, rec.stats);
          for (const [gr, v] of Object.entries(rec.byGroup)) have.byGroup[gr] = (have.byGroup[gr] || 0) + v;
        }
      }
      peakTotals.minutes += side.totals.minutes;
      for (const k of Object.keys(side.totals)) if (k !== "minutes") peakTotals[k] += side.totals[k];
      if (!peakBest || side.best.shots > peakBest.shots) peakBest = side.best;
    }
  }

  // Pair each shirt. "now" is a squad key (tournament record) or the current club season fills it.
  const nowById = nowSide.records;
  const shirts = g.shirts.map((s) => {
    let nowRec = null;
    let nowName = s.nowName || null;
    if (s.now) {
      const fav = SQUAD.find((p) => p.key === s.now);
      const mine = squadRecords.filter((r) => r.id === fav.id && fav.tournaments.includes(r.tournament));
      nowRec = mine.length ? pooled(mine) : null;
      nowName = fav.short;
    } else if (s.nowIds) {
      nowRec = pooledIds(nowById, s.nowIds);
    }
    const peakSide = s.peakSeason ? peakSeasonSides.get(s.peakSeason).records : peakRecords;
    const peakRec = pooledIds(peakSide, s.peakIds);
    return { slot: s.slot, label: s.label, group: s.group, era: s.era, nowName, peakName: s.peakName, now: nowRec, peak: peakRec };
  });

  // Guess the Side: a chart per option, drawn from the right match.
  const sides = [];
  for (const opt of SIDE_OPTIONS[club]) {
    let best = null;
    let opp = "";
    if (opt.era === "now") {
      best = nowSide.best;
    } else if (g.source === "league") {
      // Pick the era this option names (option keys pep11/msn15 map to the season keys).
      const key = opt.key === "pep11" ? "barcaPep" : "barcaMSN";
      best = peakSeasonSides.get(key)?.best;
    } else {
      // A specific final.
      const fid = opt.key === "madrid19" ? 22912 : 18245;
      const fm = (await finalDirsFor(cache, [fid])).flat();
      if (fm.length) {
        const side = await scoutSide(cache, fm, club, { log });
        best = side.best;
      }
    }
    if (!best) continue;
    opp = [best.match.home_team.home_team_name, best.match.away_team.away_team_name].find((t) => t !== club) || "";
    sides.push({ ...opt, opponentReveal: opp, date: best.match.match_date, chart: sideCharts(best, club) });
  }

  // Mode 1, Now or Never: a duel per shirt, then the XI headline (shirts the current side takes).
  const playable = shirts.filter((s) => s.now && s.peak);
  const duels = playable.map((s) => ({ ...shirtDuel(s), label: s.label, nowName: s.nowName, peakName: s.peakName, era: s.era }));
  const headline = lineupVerdict(duels);

  // Mode 3, Build the Peak XI: for each shirt the user picks current or peak. The canonical peak
  // side is on-script; a current pick trades the per-90 gains for the losses. scorePick is the
  // authority on those rows (tested in modes.test.js); we run it here so the page ships the numbers,
  // not the records. `metrics` are the same per-90 rows the duel drew, pick (now) against canonical
  // (peak).
  const xiShirts = playable.map((s) => {
    const canonical = { id: 1, slot: s.slot, group: s.group, rec: s.peak };
    const pick = { id: 2, slot: s.slot, group: s.group, rec: s.now };
    const score = scorePick(pick, canonical, PROFILE[s.group]);
    return { slot: s.slot, label: s.label, nowName: s.nowName, peakName: s.peakName, gains: score.gains, losses: score.losses };
  });

  // Mode 4, The Verdict: the team tally, led by the Now or Never headline.
  const v = verdict(nowSide.totals, peakTotals, TEAM_METRICS, { shirtGap: headline.now, shirts: headline.shirts });

  return {
    club,
    peakName: g.peakName,
    peakBlurb: g.peakBlurb,
    current: CURRENT_LABEL[club],
    headline,
    duels,
    xiShirts,
    verdict: v,
    sides,
    teamMetrics: TEAM_METRICS,
  };
}

// Finds the finals in `ids` by scanning the comp-16 match files for them, returning arrays of
// matches so callers can flatten.
async function finalDirsFor(cache, ids) {
  const comps = await cached(cache, "competitions.json");
  const out = [];
  for (const c of comps.filter((x) => x.competition_id === 16)) {
    const ms = (await cached(cache, `matches/16/${c.season_id}.json`)).filter((m) => ids.includes(m.match_id));
    if (ms.length) out.push(ms);
  }
  return out;
}

async function main() {
  const { values: a } = parseArgs({
    options: {
      cache: { type: "string", default: ".cache/statsbomb" },
      out: { type: "string", default: "dist" },
      repo: { type: "string", default: process.env.GITHUB_REPOSITORY ? `https://github.com/${process.env.GITHUB_REPOSITORY}` : "" },
    },
  });
  const d = await loadAll(a.cache, { log: console.log });
  const s = summarise(d);
  const scout = await scoutAll(a.cache, { log: console.log });
  console.log("Building the game (current side against the peak)...");
  const game = {};
  for (const club of CLUBS) {
    console.log(`  ${club}...`);
    game[club] = await buildGame(a.cache, club, scout.records, { log: console.log });
  }
  const built = new Date().toISOString().slice(0, 10);
  await mkdir(a.out, { recursive: true });
  await writeFile(path.join(a.out, "index.html"), renderPage({ ...s, scout, game, built, repoUrl: a.repo }));
  for (const f of ["style.css", "app.js"]) await copyFile(path.join("site", f), path.join(a.out, f));
  await copyFile(path.join(a.cache, LOGO_FILE), path.join(a.out, LOGO_FILE));
  await writeFile(path.join(a.out, ".nojekyll"), "");
  const g0 = game[CLUBS[0]];
  console.log(`Built ${a.out}/index.html: ${s.finals.length} finals, ${s.messi.length} Messi seasons, the game for ${Object.keys(game).join(" and ")} (${g0.club} headline ${g0.headline.now} of ${g0.headline.shirts}).`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
}
