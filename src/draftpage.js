// The draft: a build-your-XI game in the shape of the football draft games. build.mjs ships the player
// pool (one row per position, each with a data-backed overall from his percentile on that position's
// per-90 metrics) as JSON on the section; src/draft.js, shared with the browser, holds the formations,
// the weighted candidate draw, chemistry and the squad rating. This file lays out the shell only, so
// no StatsBomb data is read in the browser; site/app.js fills the pitch and runs the draft.
import { FORMATIONS, DEFAULT_FORMATION } from "./draft.js";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// The pool JSON goes into a single-quoted attribute, so apostrophes have to be escaped too.
const attr = (s) => esc(s).replace(/'/g, "&#39;");

const GROUP_LABEL = { gk: "goalkeepers", cb: "centre-backs", fb: "full-backs", cm: "midfielders", am: "wingers", fw: "forwards" };

/** A readable "15 forwards, 23 midfielders..." line for the intro, biggest groups first. */
function poolLine(pool) {
  const parts = Object.entries(pool)
    .map(([g, list]) => ({ n: list.length, text: `${list.length} ${GROUP_LABEL[g]}` }))
    .filter((p) => p.n)
    .sort((a, b) => b.n - a.n)
    .map((p) => p.text);
  if (parts.length <= 1) return parts.join("");
  return `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
}

/** The draft section: a formation picker, the pitch, and the candidate panel. app.js does the rest. */
export function draftSection(draft) {
  const { pool } = draft;
  const total = Object.values(pool).reduce((a, l) => a + l.length, 0);
  const fButtons = Object.keys(FORMATIONS)
    .map((f) => `<button class="formation-pick" data-formation="${esc(f)}" aria-pressed="${f === DEFAULT_FORMATION}">${esc(f)}</button>`)
    .join("");
  return `<section id="game" data-pool='${attr(JSON.stringify(pool))}'>
<h2>The draft</h2>
<p>Draft an all-time XI from ${total} real players, each rated only on what he did in StatsBomb open data: ${poolLine(pool)}. Pick a shape, then for each shirt you get five real candidates for that position. Draft one and move up the pitch. Players who shared a club or a tournament link up for chemistry, and your finished side carries one honest rating. No made-up numbers, no live or paid data.</p>
<div class="draft-controls">
<div class="formation-picks" role="group" aria-label="Choose a formation">${fButtons}</div>
<div class="draft-actions"><button id="draft-auto" class="draft-btn">Auto-draft</button><button id="draft-reset" class="draft-btn ghost">Reset</button></div>
</div>
<div class="draft-board">
<div class="pitch-wrap">
<div id="pitch" class="pitch" aria-label="Your XI on the pitch"></div>
<p class="squad-readout" id="squad-readout" aria-live="polite"></p>
</div>
<div id="draft-panel" class="draft-panel"><p class="draft-hint">Pick a shape, then tap the glowing shirt to draft a player for it.</p></div>
</div>
</section>`;
}
