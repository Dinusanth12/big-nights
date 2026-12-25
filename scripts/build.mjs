// Builds the site into dist/: reads StatsBomb data through the cache, keeps only the charts.
//   node scripts/build.mjs [--cache .cache/statsbomb] [--out dist]
import { copyFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { LOGO_FILE, cached, loadAll, pool } from "./fetch.mjs";
import { clubMatches, finalSummary, playerSeasons, shotsOf } from "../src/stats.js";
import { CLUB_SEASON, SQUAD, STAT_KEYS, addInto, matchEnd, matchStats, minutesFrom, TOURNAMENTS } from "../src/scout.js";
import { buildPool } from "../src/draft.js";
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
  console.log("Building the draft pool from the scouting records...");
  const pool = buildPool(scout.records);
  const draft = { pool };
  const counts = Object.entries(pool).map(([g, l]) => `${g} ${l.length}`).join(", ");
  const built = new Date().toISOString().slice(0, 10);
  await mkdir(a.out, { recursive: true });
  await writeFile(path.join(a.out, "index.html"), renderPage({ ...s, scout, draft, built, repoUrl: a.repo }));
  for (const f of ["style.css", "app.js"]) await copyFile(path.join("site", f), path.join(a.out, f));
  // The draft runs in the browser from the same tested module the build uses, so ship it and its
  // one dependency (scout.js) next to app.js; app.js imports them with <script type="module">.
  for (const f of ["draft.js", "scout.js"]) await copyFile(path.join("src", f), path.join(a.out, f));
  await copyFile(path.join(a.cache, LOGO_FILE), path.join(a.out, LOGO_FILE));
  await writeFile(path.join(a.out, ".nojekyll"), "");
  console.log(`Built ${a.out}/index.html: ${s.finals.length} finals, ${s.messi.length} Messi seasons, draft pool (${counts}).`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
}
