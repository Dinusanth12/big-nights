// The draft game shell. build.mjs ships the player pool (one row per position, each with a
// data-backed overall) as JSON on the section; src/draft.js, shared with the browser, holds the
// formations, the weighted candidate draw, chemistry, scoring and the match sim. This file lays out
// the board only, so no StatsBomb data is read in the browser; site/app.js fills it and runs the game.
import { FORMATIONS, DEFAULT_FORMATION } from "./draft.js";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// The pool JSON goes into a single-quoted attribute, so apostrophes have to be escaped too.
const attr = (s) => esc(s).replace(/'/g, "&#39;");

/** The draft section: title, a persistent scoreboard, the controls, the pitch and the pick panel. */
export function draftSection(draft) {
  const { pool } = draft;
  const total = Object.values(pool).reduce((a, l) => a + l.length, 0);
  const fButtons = Object.keys(FORMATIONS)
    .map((f) => `<button class="formation-pick" data-formation="${esc(f)}" aria-pressed="${f === DEFAULT_FORMATION}">${esc(f)}</button>`)
    .join("");
  const stat = (id, label) => `<div class="score-stat"><span class="score-val" id="${id}">0</span><span class="score-label">${label}</span></div>`;
  return `<section id="game" data-pool='${attr(JSON.stringify(pool))}'>
<header class="game-head">
<h1>Big Nights <span class="tag">FUT Draft</span></h1>
<p class="lede">Tap each face-down shirt to bring up its pick line, reveal who is in the running, and choose your XI from ${total} all-time players at their prime. Then kick off. Win to bank points.</p>
<div class="scoreboard" aria-label="Your record">
${stat("sb-points", "points")}${stat("sb-wins", "wins")}${stat("sb-streak", "streak")}${stat("sb-best", "best squad")}
</div>
</header>
<div class="draft-controls">
<div class="formation-picks" role="group" aria-label="Choose a formation">${fButtons}</div>
<div class="draft-actions"><button id="draft-auto" class="draft-btn">Auto</button><button id="draft-reset" class="draft-btn ghost">Reset</button></div>
</div>
<div class="draft-board">
<div class="pitch-wrap">
<div id="pitch" class="pitch" aria-label="Your XI on the pitch"></div>
<div class="squad-readout" id="squad-readout" aria-live="polite"></div>
</div>
<div id="draft-panel" class="draft-panel"><p class="draft-hint">Pick a shape, then tap a face-down shirt to bring up its pick line.</p></div>
</div>
</section>`;
}
