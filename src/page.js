// Assembles the site's one page: the draft game and, under it, the data credit StatsBomb's
// agreement asks every published analysis to carry. The game shell is in src/draftpage.js and
// site/app.js runs it in the browser from the same tested engine (src/draft.js).
import { draftSection } from "./draftpage.js";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function renderPage({ draft, built, repoUrl = "" }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Big Nights FUT Draft</title>
<meta name="description" content="Draft an all-time XI from real footballers rated at their prime, reveal each pick line as you go, then kick off against a CPU side. Win to bank points and build a streak.">
<link rel="stylesheet" href="style.css">
</head>
<body>
<main>
${draftSection(draft)}
<footer class="credit">
<img src="statsbomb-logo.png" alt="StatsBomb" width="140">
<span>Cards are curated prime ratings of all-time players; the project grew out of <a href="https://github.com/statsbomb/open-data">StatsBomb open data</a> and still ships its scouting tooling. Player portraits are from <a href="https://commons.wikimedia.org/">Wikimedia Commons</a> under their respective licenses. An unofficial fan project, not affiliated with StatsBomb.${repoUrl ? ` <a href="${esc(repoUrl)}">Source</a>.` : ""} Built ${esc(built)}.</span>
</footer>
</main>
<div id="tip" role="status" hidden></div>
<script type="module" src="app.js"></script>
</body>
</html>
`;
}
