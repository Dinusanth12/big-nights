// Downloads the StatsBomb open data this site needs into a local cache (never committed).
//   node scripts/fetch.mjs [--cache .cache/statsbomb]
// StatsBomb's user agreement lets anyone publish analysis of this data with their logo, but
// not redistribute the data itself, so it stays in the cache and only charts leave the build.
import { mkdir, readFile, writeFile, stat } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

export const RAW = "https://raw.githubusercontent.com/statsbomb/open-data/master/data";
export const FINALS = [2302764, 3750200, 18245, 22912, 3750201, 18236, 18242];
export const LA_LIGA = 11;
export const PREMIER_LEAGUE = { competition: 2, season: 27 };

async function exists(f) {
  try {
    return (await stat(f)).size > 0;
  } catch {
    return false;
  }
}

/** Reads a StatsBomb file through the cache, downloading it once. */
export async function cached(cache, rel, { fetchImpl = fetch, retries = 3 } = {}) {
  const file = path.join(cache, rel);
  if (await exists(file)) return JSON.parse(await readFile(file, "utf8"));
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetchImpl(`${RAW}/${rel}`);
      if (!res.ok) throw new Error(`${res.status} for ${rel}`);
      const text = await res.text();
      const data = JSON.parse(text);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, text);
      return data;
    } catch (err) {
      if (attempt >= retries) throw err;
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
}

/** Runs fn over items with at most `limit` in flight. */
export async function pool(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i], i);
    }
  });
  await Promise.all(workers);
  return out;
}

export const LOGO = "img/SB%20-%20Icon%20Lockup%20-%20Colour%20positive.png";
export const LOGO_FILE = "statsbomb-logo.png";

/** StatsBomb's logo, which their agreement asks every published analysis to carry. */
export async function logo(cache, fetchImpl = fetch) {
  const file = path.join(cache, LOGO_FILE);
  if (await exists(file)) return file;
  const res = await fetchImpl(`${RAW.replace(/\/data$/, "")}/${LOGO}`);
  if (!res.ok) throw new Error(`logo: ${res.status}`);
  await mkdir(cache, { recursive: true });
  await writeFile(file, Buffer.from(await res.arrayBuffer()));
  return file;
}

/** Every match the site uses, with its events. */
export async function loadAll(cache, { log = () => {} } = {}) {
  const comps = await cached(cache, "competitions.json");
  const laLiga = comps.filter((c) => c.competition_id === LA_LIGA && c.season_name >= "2004/2005").sort((a, b) => a.season_name.localeCompare(b.season_name));
  const finalsByComp = comps.filter((c) => c.competition_id === 16);
  const finals = [];
  for (const c of finalsByComp) {
    for (const m of await cached(cache, `matches/16/${c.season_id}.json`)) if (FINALS.includes(m.match_id)) finals.push(m);
  }
  const seasons = [];
  // Some seasons hold every club's matches; only Barcelona's are needed.
  const isBarca = (m) => [m.home_team.home_team_name, m.away_team.away_team_name].includes("Barcelona");
  for (const c of laLiga) seasons.push({ season: c.season_name, matches: (await cached(cache, `matches/${LA_LIGA}/${c.season_id}.json`)).filter(isBarca) });
  const pl = (await cached(cache, `matches/${PREMIER_LEAGUE.competition}/${PREMIER_LEAGUE.season}.json`))
    .filter((m) => [m.home_team.home_team_name, m.away_team.away_team_name].includes("Liverpool"));
  const ids = [...finals, ...seasons.flatMap((s) => s.matches), ...pl].map((m) => m.match_id);
  log(`${ids.length} matches to read`);
  const lineups = new Map();
  for (const m of [...finals, ...pl]) lineups.set(m.match_id, await cached(cache, `lineups/${m.match_id}.json`));
  await logo(cache);
  let done = 0;
  const events = new Map();
  await pool(ids, 8, async (id) => {
    events.set(id, await cached(cache, `events/${id}.json`));
    if (++done % 50 === 0) log(`  ${done}/${ids.length}`);
  });
  return { finals, seasons, pl, events, lineups };
}

async function main() {
  const { values: a } = parseArgs({ options: { cache: { type: "string", default: ".cache/statsbomb" } } });
  const t = Date.now();
  const d = await loadAll(a.cache, { log: console.log });
  console.log(`Cached ${d.events.size} matches in ${((Date.now() - t) / 1000).toFixed(0)}s: ${d.finals.length} finals, ${d.seasons.length} La Liga seasons, ${d.pl.length} Liverpool league matches.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
}
