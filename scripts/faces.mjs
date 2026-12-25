// Fetches one free Wikimedia Commons portrait per roster player and writes src/faces.json
// (a { "Player Name": "image url" } map). Run once; the map is committed so the build stays
// offline and deterministic. Images are hotlinked from upload.wikimedia.org, which Wikimedia
// permits; the page carries a Wikimedia credit alongside the StatsBomb one.
//   node scripts/faces.mjs [--out src/faces.json]
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { pathToFileURL } from "node:url";
import { ROSTER } from "../src/roster.js";

// Roster names whose Wikipedia article title differs from the carded name (disambiguation, etc.).
const TITLE = {
  "Ronaldo Nazario": "Ronaldo (Brazilian footballer)",
  "Luis Suarez": "Luis Suárez (Uruguayan footballer)",
  "Rivaldo": "Rivaldo",
  "Ronaldinho": "Ronaldinho",
  "Hristo Stoichkov": "Hristo Stoichkov",
  "Lucio": "L%C3%BAcio",
  "Pele": "Pel%C3%A9",
  "Garrincha": "Garrincha",
  "Romario": "Rom%C3%A1rio",
};

const UA = "big-nights-draft/1.0 (static football draft game; contact via github)";

// Normalise a REST thumbnail URL to the canonical CDN host and drop the tracking query. We keep the
// width the API chose: it is always <= the original, so forcing a bigger size can 400 (upscaling a
// portrait whose source is narrower). The chosen size (~320px) is ample for a card.
function normalise(src) {
  if (!src) return null;
  return src.split("?")[0].replace("//thumb.wikimedia.org/", "//upload.wikimedia.org/");
}

async function restFace(title) {
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title).replace(/%2F/g, "/")}`;
  const res = await fetch(url, { headers: { "User-Agent": UA, accept: "application/json" } });
  if (!res.ok) return null;
  const j = await res.json();
  return normalise(j.thumbnail?.source || j.originalimage?.source);
}

// Fallback for names whose article title carries diacritics the carded name drops (Pique -> Piqué):
// let the search index resolve the player, then take that page's lead image.
async function searchFace(name) {
  const url =
    "https://en.wikipedia.org/w/api.php?format=json&origin=*&action=query&redirects=1" +
    "&prop=pageimages&piprop=thumbnail&pithumbsize=400&generator=search&gsrlimit=1" +
    `&gsrsearch=${encodeURIComponent(`${name} footballer`)}`;
  const res = await fetch(url, { headers: { "User-Agent": UA, accept: "application/json" } });
  if (!res.ok) return null;
  const j = await res.json();
  const page = Object.values(j.query?.pages || {})[0];
  return normalise(page?.thumbnail?.source);
}

async function faceFor(name) {
  const title = TITLE[name] || name.replace(/ /g, "_");
  return (await restFace(title)) || (await searchFace(name));
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const { values: a } = parseArgs({ options: { out: { type: "string", default: "src/faces.json" } } });
  // Resume from whatever is already saved so a re-run only fills gaps and stays polite to the API.
  const faces = await readFile(a.out, "utf8").then(JSON.parse).catch(() => ({}));
  const misses = [];
  const names = ROSTER.map((p) => p.name);
  // One request at a time, spaced out: Wikimedia throttles bursts, and a cached fill is cheap anyway.
  for (const name of names) {
    if (faces[name]) continue;
    let photo = null;
    for (let attempt = 0; attempt < 3 && !photo; attempt++) {
      try {
        photo = await faceFor(name);
      } catch {
        await sleep(1500);
      }
      if (!photo) await sleep(1200);
    }
    if (photo) faces[name] = photo;
    else misses.push(name);
    await sleep(250);
  }
  const ordered = Object.fromEntries(names.filter((n) => faces[n]).map((n) => [n, faces[n]]));
  await writeFile(a.out, `${JSON.stringify(ordered, null, 2)}\n`);
  console.log(`Wrote ${Object.keys(ordered).length}/${names.length} faces to ${a.out}.`);
  if (misses.length) console.log(`No portrait for: ${misses.join(", ")}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
}
