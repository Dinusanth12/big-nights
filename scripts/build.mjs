// Builds the site into dist/: reads StatsBomb data through the cache, keeps only the charts.
//   node scripts/build.mjs [--cache .cache/statsbomb] [--out dist]
import { copyFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { LOGO_FILE, loadAll } from "./fetch.mjs";
import { clubMatches, finalSummary, playerSeasons } from "../src/stats.js";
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
  const built = new Date().toISOString().slice(0, 10);
  await mkdir(a.out, { recursive: true });
  await writeFile(path.join(a.out, "index.html"), renderPage({ ...s, built, repoUrl: a.repo }));
  for (const f of ["style.css", "app.js"]) await copyFile(path.join("site", f), path.join(a.out, f));
  await copyFile(path.join(a.cache, LOGO_FILE), path.join(a.out, LOGO_FILE));
  await writeFile(path.join(a.out, ".nojekyll"), "");
  console.log(`Built ${a.out}/index.html: ${s.finals.length} finals, ${s.messi.length} Messi seasons, ${s.lfc.length} Liverpool games.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
}
