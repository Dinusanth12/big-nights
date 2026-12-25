// Builds the site into dist/: reads StatsBomb data through the cache, builds the draft pool, and
// writes the one-page draft game. No data itself is shipped, only the per-position player pool.
//   node scripts/build.mjs [--cache .cache/statsbomb] [--out dist]
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { LOGO_FILE, cached, logo, pool } from "./fetch.mjs";
import { shotsOf } from "../src/stats.js";
import { CLUB_SEASON, SQUAD, STAT_KEYS, addInto, matchEnd, matchStats, minutesFrom, TOURNAMENTS } from "../src/scout.js";
import { rosterPool } from "../src/roster.js";
import { renderPage } from "../src/page.js";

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
  // The draft now rates players on the curated prime roster (src/roster.js), so the build no longer
  // has to scout every StatsBomb tournament to serve the game. We still pull the StatsBomb logo for
  // the data credit the open-data agreement asks every published build to carry.
  await logo(a.cache);
  console.log("Building the draft pool from the curated prime roster...");
  // Player portraits (Wikimedia Commons) come from the committed faces map that scripts/faces.mjs
  // builds, so the build stays offline and deterministic. Missing a face just falls back to initials.
  const faces = await readFile("src/faces.json", "utf8").then(JSON.parse).catch(() => ({}));
  const pool = rosterPool(undefined, faces);
  const counts = Object.entries(pool).map(([g, l]) => `${g} ${l.length}`).join(", ");
  const built = new Date().toISOString().slice(0, 10);
  await mkdir(a.out, { recursive: true });
  await writeFile(path.join(a.out, "index.html"), renderPage({ draft: { pool }, built, repoUrl: a.repo }));
  for (const f of ["style.css", "app.js"]) await copyFile(path.join("site", f), path.join(a.out, f));
  // The game runs in the browser from the same tested modules the build uses, so ship them next to
  // app.js; app.js imports them with <script type="module">.
  for (const f of ["draft.js", "scout.js", "roster.js"]) await copyFile(path.join("src", f), path.join(a.out, f));
  await copyFile(path.join(a.cache, LOGO_FILE), path.join(a.out, LOGO_FILE));
  await writeFile(path.join(a.out, ".nojekyll"), "");
  console.log(`Built ${a.out}/index.html: draft pool (${counts}).`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
}
